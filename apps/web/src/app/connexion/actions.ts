"use server";

import {
  type Country,
  describePhoneNumberError,
  describeRequestCodeError,
  describeVerifyCodeError,
  normalisePhoneNumber,
  type OtpChannel,
  purgeExpiredRecords,
  requestSignInCode,
  verifySignInCode,
} from "@tiguidou/domain";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { services } from "../../server/services";
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "../../server/sessions";
import type { SignInState } from "./state";

const COUNTRIES: readonly Country[] = ["CM", "CI"];

/** Both steps of the sign-in form; every rule lives in the domain use cases (auth-telephone.feature). */
export async function signInAction(state: SignInState, form: FormData): Promise<SignInState> {
  const intent = text(form, "intent");
  const country = COUNTRIES.find((c) => c === form.get("country")) ?? state.country;
  const phone = text(form, "phone");
  if (intent === "verify") return verify(country, phone, text(form, "code").trim());
  const channel: OtpChannel = intent === "request-sms" || form.get("channel") === "sms" ? "sms" : "whatsapp";
  return request(country, phone, channel);
}

async function request(country: Country, raw: string, channel: OtpChannel): Promise<SignInState> {
  const base = { step: "phone", country, phone: raw, message: null, offerSms: false } as const;
  const normalised = normalisePhoneNumber(raw, country);
  if (!normalised.ok) return { ...base, message: describePhoneNumberError(normalised.error) };

  const s = services();
  // Storage minimisation (docs/10): on each code request until an Inngest schedule takes over.
  await purgeExpiredRecords({ ...s, sessions: s.sessionRecords })();
  const result = await requestSignInCode({ ...s, policy: s.config.otp })({
    phone: normalised.value.phone,
    country: normalised.value.country,
    channel,
    connection: s.connections.keyFor(await clientAddress(), s.clock.now()),
  });
  if (result.ok) {
    return {
      step: "code",
      country: normalised.value.country,
      phone: normalised.value.phone,
      message: null,
      offerSms: false,
    };
  }
  if (result.error.kind === "undeliverable" && result.error.offer !== null)
    return { ...base, offerSms: true };
  return { ...base, message: describeRequestCodeError(result.error, normalised.value.country) };
}

async function verify(country: Country, phone: string, code: string): Promise<SignInState> {
  const base = { step: "code", country, phone, message: null, offerSms: false } as const;
  const normalised = normalisePhoneNumber(phone, country);
  if (!normalised.ok) return { ...base, step: "phone", message: describePhoneNumberError(normalised.error) };

  const s = services();
  const result = await verifySignInCode({ ...s, policy: s.config.otp })({
    phone: normalised.value.phone,
    country: normalised.value.country,
    code,
  });
  if (!result.ok) return { ...base, message: describeVerifyCodeError(result.error) };

  const jar = await cookies();
  const cookie = await s.sessions.open(
    result.value.candidateId,
    s.clock.now(),
    jar.get(SESSION_COOKIE)?.value,
  );
  jar.set(SESSION_COOKIE, cookie, SESSION_COOKIE_OPTIONS);
  redirect("/espace");
}

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

/** The client's address as the platform's proxy reports it; only ever used through a salted daily hash. */
async function clientAddress(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "unknown";
}
