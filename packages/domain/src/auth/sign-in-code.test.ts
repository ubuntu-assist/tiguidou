import { describe, expect, it } from "vitest";

import type { Candidate } from "../model/candidate";
import type { OtpChallenge, OtpPolicy, OtpRequest } from "../model/otp";
import type { PhoneE164 } from "../model/phone";
import type { OtpChannel, OtpMessage } from "../ports/otp-sender";
import { checkCandidateText } from "../content/check";
import { fitsInOneSms, isGsm7Basic } from "../messaging/gsm7";
import { err, ok } from "../result";
import {
  describeRequestCodeError,
  describeVerifyCodeError,
  requestSignInCode,
  signInCodeMessage,
  SMS_FALLBACK_OFFER,
  verifySignInCode,
} from "./sign-in-code";

const POLICY: OtpPolicy = {
  expiryMinutes: 5,
  maxAttempts: 5,
  lockoutMinutes: 15,
  maxPerPhonePerHour: 3,
  maxPerConnectionPerHour: 60,
};
const AICHA = "+237677123456" as PhoneE164;
const CONNECTION = "connection-aicha";
const MINUTE = 60_000;

/** Every dependency in memory; the clock starts at 9 h 00 in Douala. */
function setup(options: { failing?: OtpChannel[]; candidates?: Candidate[] } = {}) {
  let now = new Date("2027-03-01T09:00:00+01:00");
  let nextCode = 100000;
  let nextId = 0;
  const sent: OtpMessage[] = [];
  const challenges = new Map<string, OtpChallenge>();
  const requests: OtpRequest[] = [];
  const candidates = [...(options.candidates ?? [])];
  const clock = { now: () => new Date(now.getTime()) };
  const deps = {
    clock,
    ids: { next: () => `id-${String((nextId += 1))}` },
    codes: { next: () => String((nextCode += 1)) },
    hasher: { hash: (s: string) => `h(${s})`, matches: (s: string, h: string) => h === `h(${s})` },
    challenges: {
      findLatest: (phone: PhoneE164) =>
        Promise.resolve([...challenges.values()].filter((c) => c.phone === phone).at(-1) ?? null),
      findById: (id: string) => Promise.resolve(challenges.get(id) ?? null),
      findByCodeHash: (phone: PhoneE164, codeHash: string) =>
        Promise.resolve(
          [...challenges.values()].find((c) => c.phone === phone && c.codeHash === codeHash) ?? null,
        ),
      save: (c: OtpChallenge) => {
        challenges.set(c.id, c);
        return Promise.resolve();
      },
      deleteSettled: () => Promise.resolve(0),
    },
    requests: {
      record: (r: OtpRequest) => {
        requests.push(r);
        return Promise.resolve();
      },
      deleteUpTo: () => Promise.resolve(0),
      listSince: (filter: { phone: PhoneE164 } | { connection: string }, since: Date) =>
        Promise.resolve(
          requests.filter(
            (r) =>
              r.at > since &&
              ("phone" in filter ? r.phone === filter.phone : r.connection === filter.connection),
          ),
        ),
    },
    otp: {
      send: (m: OtpMessage) => {
        if (options.failing?.includes(m.channel))
          return Promise.resolve(err({ kind: "undeliverable" as const, channel: m.channel }));
        sent.push(m);
        return Promise.resolve(ok(undefined));
      },
    },
    candidates: {
      findById: (id: string) => Promise.resolve(candidates.find((c) => c.id === id) ?? null),
      findByPhone: (phone: PhoneE164) => Promise.resolve(candidates.find((c) => c.phone === phone) ?? null),
      save: (c: Candidate) => {
        candidates.push(c);
        return Promise.resolve();
      },
    },
    policy: POLICY,
  };
  const request = (input: { channel?: OtpChannel; phone?: PhoneE164; connection?: string } = {}) =>
    requestSignInCode(deps)({ phone: AICHA, country: "CM", connection: CONNECTION, ...input });
  const verify = (code: string) => verifySignInCode(deps)({ phone: AICHA, country: "CM", code });
  const lastCode = () => sent.at(-1)?.code ?? "";
  const advance = (ms: number) => {
    now = new Date(now.getTime() + ms);
  };
  return { request, verify, sent, requests, candidates, lastCode, advance };
}

describe("requestSignInCode", () => {
  it("sends a code on WhatsApp by default, with the approved message", async () => {
    const t = setup();
    const result = await t.request();
    expect(result).toEqual({
      ok: true,
      value: { channel: "whatsapp", expiresAt: new Date("2027-03-01T09:05:00+01:00") },
    });
    expect(t.sent).toEqual([
      { phone: AICHA, channel: "whatsapp", code: "100001", text: signInCodeMessage("100001", 5, "whatsapp") },
    ]);
  });

  it("sends by SMS when asked", async () => {
    const t = setup();
    await t.request({ channel: "sms" });
    expect(t.sent[0]?.channel).toBe("sms");
  });

  it("offers SMS, without sending it, when WhatsApp cannot deliver; a failed send is not counted", async () => {
    const t = setup({ failing: ["whatsapp"] });
    expect(await t.request()).toEqual({
      ok: false,
      error: { kind: "undeliverable", channel: "whatsapp", offer: SMS_FALLBACK_OFFER },
    });
    expect(t.sent).toEqual([]);
    expect(t.requests).toHaveLength(0);
  });

  it("keeps the previous code valid when sending a new one fails", async () => {
    const t = setup({ failing: ["whatsapp"] });
    await t.request({ channel: "sms" });
    const delivered = t.lastCode();
    await t.request(); // WhatsApp fails
    expect((await t.verify(delivered)).ok).toBe(true);
  });

  it("offers nothing more when SMS cannot deliver", async () => {
    const t = setup({ failing: ["sms"] });
    expect(await t.request({ channel: "sms" })).toEqual({
      ok: false,
      error: { kind: "undeliverable", channel: "sms", offer: null },
    });
  });

  it("refuses a 4th code in a rolling hour and says when the oldest one leaves the window", async () => {
    const t = setup();
    await t.request();
    t.advance(10 * MINUTE);
    await t.request();
    t.advance(10 * MINUTE);
    await t.request();
    t.advance(20 * MINUTE); // 9 h 40
    const refused = await t.request();
    expect(refused).toEqual({
      ok: false,
      error: { kind: "phone_limit", retryAt: new Date("2027-03-01T10:00:00+01:00") },
    });
    expect(t.sent).toHaveLength(3);
    expect(t.requests).toHaveLength(3); // a refused request is not counted
    t.advance(20 * MINUTE); // 10 h 00: the 9 h 00 request has left the window
    expect((await t.request()).ok).toBe(true);
  });

  it("refuses at the per-connection ceiling, whatever the numbers", async () => {
    const t = setup();
    for (let i = 0; i < 59; i += 1) {
      await t.request({ phone: `+2376000000${String(i).padStart(2, "0")}` as PhoneE164 });
    }
    expect((await t.request()).ok).toBe(true); // the 60th
    expect(await t.request({ phone: "+237699999999" as PhoneE164 })).toEqual({
      ok: false,
      error: { kind: "connection_limit" },
    });
    expect((await t.request({ connection: "another-connection" })).ok).toBe(true);
  });

  it("refuses any channel during the lockout, with the remaining minutes rounded up, and accepts at its end", async () => {
    const t = setup();
    await t.request();
    for (let i = 0; i < 5; i += 1) await t.verify("000000");
    t.advance(MINUTE / 2);
    expect(await t.request({ channel: "sms" })).toEqual({
      ok: false,
      error: { kind: "locked", retryInMinutes: 15 },
    });
    t.advance(14 * MINUTE + MINUTE / 2); // exactly the end of the lockout
    expect((await t.request()).ok).toBe(true);
  });
});

describe("verifySignInCode", () => {
  it("signs in with the code received and creates the candidate at the first sign-in", async () => {
    const t = setup();
    await t.request();
    const result = await t.verify(t.lastCode());
    expect(result).toEqual({ ok: true, value: { candidateId: "id-2", accountCreated: true } });
    expect(t.candidates).toEqual([
      {
        id: "id-2",
        phone: AICHA,
        country: "CM",
        displayName: null,
        targetExam: null,
        targetNclc: null,
        createdAt: new Date("2027-03-01T09:00:00+01:00"),
      },
    ]);
  });

  it("signs a known number into its account, without creating another", async () => {
    const existing: Candidate = {
      id: "candidate-1" as Candidate["id"],
      phone: AICHA,
      country: "CM",
      displayName: "Aïcha",
      targetExam: "TCF_CANADA",
      targetNclc: 9,
      createdAt: new Date("2027-01-01T00:00:00Z"),
    };
    const t = setup({ candidates: [existing] });
    await t.request();
    expect(await t.verify(t.lastCode())).toEqual({
      ok: true,
      value: { candidateId: "candidate-1", accountCreated: false },
    });
    expect(t.candidates).toHaveLength(1);
  });

  it("counts wrong codes down, then accepts the right one", async () => {
    const t = setup();
    await t.request();
    expect(await t.verify("000000")).toEqual({ ok: false, error: { kind: "wrong_code", attemptsLeft: 4 } });
    for (let i = 0; i < 3; i += 1) await t.verify("000000");
    expect((await t.verify(t.lastCode())).ok).toBe(true);
  });

  it("invalidates the code and locks the phone at the 5th wrong code", async () => {
    const t = setup();
    await t.request();
    for (let i = 0; i < 4; i += 1) await t.verify("000000");
    expect(await t.verify("000000")).toEqual({ ok: false, error: { kind: "locked", retryInMinutes: 15 } });
    t.advance(MINUTE);
    expect(await t.verify(t.lastCode())).toEqual({
      ok: false,
      error: { kind: "locked", retryInMinutes: 14 },
    });
  });

  it("accepts a code just before its expiry and refuses it at the expiry instant", async () => {
    const t = setup();
    await t.request();
    t.advance(5 * MINUTE - 1000);
    expect((await t.verify(t.lastCode())).ok).toBe(true);
    const u = setup();
    await u.request();
    u.advance(5 * MINUTE);
    expect(await u.verify(u.lastCode())).toEqual({ ok: false, error: { kind: "expired" } });
  });

  it("accepts a code only once", async () => {
    const t = setup();
    await t.request();
    const code = t.lastCode();
    await t.verify(code);
    expect(await t.verify(code)).toEqual({ ok: false, error: { kind: "no_longer_valid" } });
  });

  it("refuses the previous code once a new one was sent, and the new one stays valid", async () => {
    const t = setup();
    await t.request();
    const first = t.lastCode();
    t.advance(2 * MINUTE);
    await t.request();
    const second = t.lastCode();
    t.advance(MINUTE);
    expect(await t.verify(first)).toEqual({ ok: false, error: { kind: "no_longer_valid" } });
    // A replaced code is not a guess: it does not use up an attempt on the new code.
    expect(await t.verify("000000")).toEqual({ ok: false, error: { kind: "wrong_code", attemptsLeft: 4 } });
    expect((await t.verify(second)).ok).toBe(true);
  });

  it("refuses when no code was requested", async () => {
    expect(await setup().verify("123456")).toEqual({ ok: false, error: { kind: "no_code" } });
  });
});

describe("messages (docs/12 § Sign-in copy)", () => {
  it("builds the WhatsApp message with docs/12 typography, and it passes the content check", () => {
    const text = signInCodeMessage("482913", 5, "whatsapp");
    expect(text).toBe(
      "Ton code Tiguidou\u00A0: 482913. Il expire dans 5 minutes. Ne le partage avec personne, y compris quelqu'un qui dit travailler pour Tiguidou.",
    );
    expect(checkCandidateText(text, { immigrationAdvicePhrases: [] }).ok).toBe(true);
  });

  it("builds the SMS message with the same wording in plain GSM characters", () => {
    expect(signInCodeMessage("482913", 5, "sms")).toBe(
      "Ton code Tiguidou : 482913. Il expire dans 5 minutes. Ne le partage avec personne, y compris quelqu'un qui dit travailler pour Tiguidou.",
    );
  });

  it.each([1, 5, 15, 99])("keeps the SMS in one segment with a %d-minute expiry", (minutes) => {
    const text = signInCodeMessage("999999", minutes, "sms");
    expect(isGsm7Basic(text)).toBe(true);
    expect(text.length).toBeLessThanOrEqual(160);
    expect(fitsInOneSms(text)).toBe(true);
  });

  it.each([
    [{ kind: "wrong_code", attemptsLeft: 4 }, "Code incorrect. Il te reste 4 essais."],
    [{ kind: "wrong_code", attemptsLeft: 1 }, "Code incorrect. Il te reste 1 essai."],
    [{ kind: "expired" }, "Ce code a expiré. Demande un nouveau code."],
    [{ kind: "no_code" }, "Ce code n'est plus valable. Demande un nouveau code."],
    [{ kind: "no_longer_valid" }, "Ce code n'est plus valable. Demande un nouveau code."],
    [{ kind: "locked", retryInMinutes: 15 }, "Trop d'essais. Réessaie dans 15 minutes."],
    [{ kind: "locked", retryInMinutes: 1 }, "Trop d'essais. Réessaie dans 1 minute."],
  ] as const)("verify error %j", (error, text) => {
    expect(describeVerifyCodeError(error)).toBe(text);
  });

  it.each([
    [{ kind: "locked", retryInMinutes: 5 }, "Trop d'essais. Réessaie dans 5 minutes."],
    [{ kind: "connection_limit" }, "Trop de demandes depuis cette connexion. Réessaie un peu plus tard."],
    [
      { kind: "phone_limit", retryAt: new Date("2027-03-01T10:00:00+01:00") },
      "Tu as demandé trop de codes. Tu pourras en redemander un à 10 h 00.",
    ],
    [{ kind: "undeliverable", channel: "whatsapp", offer: SMS_FALLBACK_OFFER }, "Recevoir le code par SMS"],
    [
      { kind: "undeliverable", channel: "sms", offer: null },
      "Le code n'a pas pu être envoyé. Réessaie un peu plus tard.",
    ],
  ] as const)("request error %j", (error, text) => {
    expect(describeRequestCodeError(error, "CM")).toBe(text);
  });
});
