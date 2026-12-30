import { type Config, loadConfig } from "@tiguidou/config";
import { DrizzleCandidateRepository } from "@tiguidou/db";
import type { PhoneE164 } from "@tiguidou/domain";
import { InMemoryCandidateRepository } from "@tiguidou/test-support/fakes";
import { describe, expect, it } from "vitest";

import { buildServices } from "./services";
import { UnconfiguredOtpSender } from "./unconfigured-otp-sender";

const STRONG = "x".repeat(32);
const LOCAL_DB = process.env["DATABASE_URL"];

function configFor(env: Record<string, string>): Config {
  const result = loadConfig(env);
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
}

const production = (url: string) =>
  configFor({ APP_ENV: "production", OTP_PEPPER: STRONG, SESSION_SECRET: STRONG, DATABASE_URL: url });

describe("buildServices", () => {
  it("local and test run on in-memory repositories and the fake sender", () => {
    const s = buildServices(configFor({ APP_ENV: "test" }));
    expect(s.candidates).toBeInstanceOf(InMemoryCandidateRepository);
    expect(s.testOtp).not.toBeNull();
    expect(s.otp).toBe(s.testOtp);
  });

  it("staging and production run on Postgres, with no fake sender to read codes from", () => {
    const s = buildServices(production("postgres://app:pw@db.invalid:5432/tiguidou"));
    expect(s.candidates).toBeInstanceOf(DrizzleCandidateRepository);
    expect(s.testOtp).toBeNull();
    expect(s.otp).toBeInstanceOf(UnconfiguredOtpSender);
  });

  it("the unconfigured sender refuses to send rather than pretend", async () => {
    const sent = await new UnconfiguredOtpSender().send({
      phone: "+237690000001" as PhoneE164,
      code: "123456",
      channel: "whatsapp",
      text: "…",
    });
    expect(sent).toEqual({ ok: false, error: { kind: "undeliverable", channel: "whatsapp" } });
  });

  describe.runIf(LOCAL_DB)("on the local Postgres (DATABASE_URL, no TLS)", () => {
    const url = LOCAL_DB ?? "";

    it("production refuses to talk to a database without TLS", async () => {
      const s = buildServices(production(url));
      const failure: unknown = await s.candidates
        .findByPhone("+237690000001" as PhoneE164)
        .catch((e: unknown) => e);
      expect(failure).toBeInstanceOf(Error);
      expect(String((failure as Error).cause)).toMatch(/SSL/i);
    });
  });
});
