/*
 * Sign-in with a one-time code (features/auth-telephone.feature, docs/10 § Application security).
 *
 * Request: lockout → per-phone limit (rolling hour) → per-connection ceiling → send → only if the provider accepted
 * it, the new code replaces the previous one and the request is counted. Verify: lockout → only the latest active code → strict expiry → keyed-hash comparison → wrong codes
 * counted on the code, the last one invalidating it and locking the phone → single use → candidate created at the
 * first confirmed sign-in.
 */
import type { Candidate } from "../model/candidate";
import type { Country } from "../model/country";
import type { CandidateId, OtpChallengeId } from "../model/ids";
import type { OtpChallenge, OtpPolicy } from "../model/otp";
import type { PhoneE164 } from "../model/phone";
import type { Clock, IdGenerator } from "../ports/clock";
import type { CodeGenerator, OtpChallengeRepository, OtpRequestLog, SecretHasher } from "../ports/otp";
import type { OtpChannel, OtpSender } from "../ports/otp-sender";
import type { CandidateRepository } from "../ports/repositories";
import { formatTime } from "../format/time";
import { err, ok, type Result } from "../result";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

/** Code requests are counted over a rolling hour; older ones no longer matter (and are purged, docs/10). */
export const OTP_REQUEST_WINDOW_MS = HOUR_MS;

/** The button offered when WhatsApp could not deliver the code; SMS is never sent automatically (docs/10). */
export const SMS_FALLBACK_OFFER = "Recevoir le code par SMS";

/**
 * The code message (docs/12 § Sign-in copy, SIM-swap aware), same wording on both channels. The SMS uses only the
 * GSM 7-bit alphabet so it fits in one SMS (plain space before « : »); WhatsApp keeps docs/12 typography.
 */
export function signInCodeMessage(code: string, expiryMinutes: number, channel: OtpChannel): string {
  const beforeColon = channel === "sms" ? " " : "\u00A0";
  return (
    `Ton code Tiguidou${beforeColon}: ${code}. Il expire dans ${String(expiryMinutes)} minutes. ` +
    "Ne le partage avec personne, y compris quelqu'un qui dit travailler pour Tiguidou."
  );
}

// ── Request ──────────────────────────────────────────────────────────────────

export interface RequestSignInCodeDeps {
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly codes: CodeGenerator;
  readonly hasher: SecretHasher;
  readonly challenges: OtpChallengeRepository;
  readonly requests: OtpRequestLog;
  readonly otp: OtpSender;
  readonly policy: OtpPolicy;
}

export interface RequestSignInCodeInput {
  readonly phone: PhoneE164;
  readonly country: Country;
  /** WhatsApp unless the candidate chose SMS. */
  readonly channel?: OtpChannel;
  /** Opaque key of the internet connection (a salted IP hash from the web layer). */
  readonly connection: string;
}

export type RequestCodeError =
  | { readonly kind: "locked"; readonly retryInMinutes: number }
  | { readonly kind: "phone_limit"; readonly retryAt: Date }
  | { readonly kind: "connection_limit" }
  | { readonly kind: "undeliverable"; readonly channel: OtpChannel; readonly offer: string | null };

export interface CodeSent {
  readonly channel: OtpChannel;
  readonly expiresAt: Date;
}

export const requestSignInCode =
  (deps: RequestSignInCodeDeps) =>
  async (input: RequestSignInCodeInput): Promise<Result<CodeSent, RequestCodeError>> => {
    const { clock, policy } = deps;
    const now = clock.now();
    const channel = input.channel ?? "whatsapp";

    const latest = await deps.challenges.findLatest(input.phone);
    if (latest?.lockedUntil && now < latest.lockedUntil) {
      return err({ kind: "locked", retryInMinutes: minutesUntil(latest.lockedUntil, now) });
    }

    const hourAgo = new Date(now.getTime() - OTP_REQUEST_WINDOW_MS);
    const byPhone = await deps.requests.listSince({ phone: input.phone }, hourAgo);
    const oldest = byPhone[0];
    if (byPhone.length >= policy.maxPerPhonePerHour && oldest) {
      return err({ kind: "phone_limit", retryAt: new Date(oldest.at.getTime() + OTP_REQUEST_WINDOW_MS) });
    }
    const byConnection = await deps.requests.listSince({ connection: input.connection }, hourAgo);
    if (byConnection.length >= policy.maxPerConnectionPerHour) return err({ kind: "connection_limit" });

    const code = deps.codes.next();
    const sent = await deps.otp.send({
      phone: input.phone,
      channel,
      code,
      text: signInCodeMessage(code, policy.expiryMinutes, channel),
    });
    // A send the provider reports as failed changes nothing: the previous code stays valid and the request is not
    // counted (the SMS resend that follows is a request of its own).
    if (!sent.ok) {
      return err({
        kind: "undeliverable",
        channel,
        offer: channel === "whatsapp" ? SMS_FALLBACK_OFFER : null,
      });
    }

    if (latest?.status === "active") await deps.challenges.save({ ...latest, status: "replaced" });
    await deps.challenges.save({
      id: deps.ids.next() as OtpChallengeId,
      phone: input.phone,
      codeHash: deps.hasher.hash(code),
      channel,
      createdAt: now,
      expiresAt: new Date(now.getTime() + policy.expiryMinutes * MINUTE_MS),
      wrongAttempts: 0,
      status: "active",
      lockedUntil: null,
    });
    await deps.requests.record({ phone: input.phone, connection: input.connection, channel, at: now });
    return ok({ channel, expiresAt: new Date(now.getTime() + policy.expiryMinutes * MINUTE_MS) });
  };

// ── Verify ───────────────────────────────────────────────────────────────────

export interface VerifySignInCodeDeps {
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly hasher: SecretHasher;
  readonly challenges: OtpChallengeRepository;
  readonly candidates: CandidateRepository;
  readonly policy: OtpPolicy;
}

export interface VerifySignInCodeInput {
  readonly phone: PhoneE164;
  /** Country of the number, recorded on the account created at the first sign-in. */
  readonly country: Country;
  readonly code: string;
}

export type VerifyCodeError =
  | { readonly kind: "no_code" }
  | { readonly kind: "no_longer_valid" }
  | { readonly kind: "expired" }
  | { readonly kind: "wrong_code"; readonly attemptsLeft: number }
  | { readonly kind: "locked"; readonly retryInMinutes: number };

export interface SignedIn {
  readonly candidateId: CandidateId;
  readonly accountCreated: boolean;
}

export const verifySignInCode =
  (deps: VerifySignInCodeDeps) =>
  async (input: VerifySignInCodeInput): Promise<Result<SignedIn, VerifyCodeError>> => {
    const now = deps.clock.now();
    const challenge = await deps.challenges.findLatest(input.phone);
    if (!challenge) return err({ kind: "no_code" });
    if (challenge.lockedUntil && now < challenge.lockedUntil) {
      return err({ kind: "locked", retryInMinutes: minutesUntil(challenge.lockedUntil, now) });
    }
    if (challenge.status !== "active") return err({ kind: "no_longer_valid" });
    if (now >= challenge.expiresAt) return err({ kind: "expired" });

    if (!deps.hasher.matches(input.code, challenge.codeHash)) {
      // A code this phone received before (used or replaced) is not a guess: refused without using an attempt.
      const earlier = await deps.challenges.findByCodeHash(input.phone, deps.hasher.hash(input.code));
      if (earlier && earlier.id !== challenge.id) return err({ kind: "no_longer_valid" });
      return wrongCode(deps, challenge, now);
    }
    await deps.challenges.save({ ...challenge, status: "consumed" });

    const existing = await deps.candidates.findByPhone(input.phone);
    if (existing) return ok({ candidateId: existing.id, accountCreated: false });
    const candidate: Candidate = {
      id: deps.ids.next() as CandidateId,
      phone: input.phone,
      country: input.country,
      displayName: null,
      targetExam: null,
      targetNclc: null,
      createdAt: now,
    };
    await deps.candidates.save(candidate);
    return ok({ candidateId: candidate.id, accountCreated: true });
  };

async function wrongCode(
  deps: VerifySignInCodeDeps,
  challenge: OtpChallenge,
  now: Date,
): Promise<Result<never, VerifyCodeError>> {
  const wrongAttempts = challenge.wrongAttempts + 1;
  if (wrongAttempts >= deps.policy.maxAttempts) {
    const lockedUntil = new Date(now.getTime() + deps.policy.lockoutMinutes * MINUTE_MS);
    await deps.challenges.save({ ...challenge, wrongAttempts, status: "invalidated", lockedUntil });
    return err({ kind: "locked", retryInMinutes: deps.policy.lockoutMinutes });
  }
  await deps.challenges.save({ ...challenge, wrongAttempts });
  return err({ kind: "wrong_code", attemptsLeft: deps.policy.maxAttempts - wrongAttempts });
}

/** Whole minutes left, rounded up: 30 seconds left is « 1 minute ». */
function minutesUntil(instant: Date, now: Date): number {
  return Math.ceil((instant.getTime() - now.getTime()) / MINUTE_MS);
}

// ── Copy (docs/12 § Sign-in copy) ────────────────────────────────────────────

const plural = (n: number, singular: string, pluralForm: string) =>
  `${String(n)} ${n === 1 ? singular : pluralForm}`;

const tooManyAttempts = (minutes: number) =>
  `Trop d'essais. Réessaie dans ${plural(minutes, "minute", "minutes")}.`;

export function describeVerifyCodeError(error: VerifyCodeError): string {
  switch (error.kind) {
    case "wrong_code":
      return `Code incorrect. Il te reste ${plural(error.attemptsLeft, "essai", "essais")}.`;
    case "expired":
      return "Ce code a expiré. Demande un nouveau code.";
    case "no_code":
    case "no_longer_valid":
      return "Ce code n'est plus valable. Demande un nouveau code.";
    case "locked":
      return tooManyAttempts(error.retryInMinutes);
  }
}

export function describeRequestCodeError(error: RequestCodeError, country: Country): string {
  switch (error.kind) {
    case "locked":
      return tooManyAttempts(error.retryInMinutes);
    case "phone_limit":
      return `Tu as demandé trop de codes. Tu pourras en redemander un à ${formatTime(error.retryAt, country)}.`;
    case "connection_limit":
      return "Trop de demandes depuis cette connexion. Réessaie un peu plus tard.";
    case "undeliverable":
      return error.offer ?? "Le code n'a pas pu être envoyé. Réessaie un peu plus tard.";
  }
}
