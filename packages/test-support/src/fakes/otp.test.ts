import type { OtpChallenge, OtpChallengeId, PhoneE164 } from "@tiguidou/domain";
import { describe, expect, it } from "vitest";

import {
  FakeCodeGenerator,
  FakeSecretHasher,
  InMemoryOtpChallengeRepository,
  InMemoryOtpRequestLog,
} from "./otp";

const phone = "+237677123456" as PhoneE164;

describe("FakeCodeGenerator", () => {
  it("returns scripted codes first, then a sequence", () => {
    const codes = new FakeCodeGenerator().willReturn("482913");
    expect([codes.next(), codes.next(), codes.next()]).toEqual(["482913", "100001", "100002"]);
  });
});

describe("FakeSecretHasher", () => {
  it("matches only the secret it hashed", () => {
    const hasher = new FakeSecretHasher();
    expect(hasher.matches("123456", hasher.hash("123456"))).toBe(true);
    expect(hasher.matches("123457", hasher.hash("123456"))).toBe(false);
  });
});

describe("InMemoryOtpChallengeRepository", () => {
  it("finds the most recent challenge of a phone and copies rows", async () => {
    const repository = new InMemoryOtpChallengeRepository();
    const challenge = (id: string, createdAt: string): OtpChallenge => ({
      id: id as OtpChallengeId,
      phone,
      codeHash: "h",
      channel: "whatsapp",
      createdAt: new Date(createdAt),
      expiresAt: new Date(createdAt),
      wrongAttempts: 0,
      status: "active",
      lockedUntil: null,
    });
    await repository.save(challenge("b", "2027-03-01T09:02:00Z"));
    await repository.save(challenge("a", "2027-03-01T09:00:00Z"));
    expect((await repository.findLatest(phone))?.id).toBe("b");
    expect(await repository.findLatest("+2250708123456" as PhoneE164)).toBeNull();
    expect(await repository.findById("a" as OtpChallengeId)).toEqual(challenge("a", "2027-03-01T09:00:00Z"));
    expect((await repository.findByCodeHash(phone, "h"))?.phone).toBe(phone);
    expect(await repository.findByCodeHash(phone, "other")).toBeNull();
  });
});

describe("InMemoryOtpRequestLog", () => {
  it("lists requests strictly after an instant, by phone or by connection, oldest first", async () => {
    const log = new InMemoryOtpRequestLog();
    const at = (time: string) => new Date(`2027-03-01T${time}:00Z`);
    await log.record({ phone, connection: "c1", channel: "sms", at: at("09:20") });
    await log.record({ phone, connection: "c1", channel: "sms", at: at("09:00") });
    await log.record({
      phone: "+2250708123456" as PhoneE164,
      connection: "c1",
      channel: "sms",
      at: at("09:10"),
    });
    expect((await log.listSince({ phone }, at("09:00"))).map((r) => r.at)).toEqual([at("09:20")]);
    expect(await log.listSince({ connection: "c1" }, at("08:00"))).toHaveLength(3);
    expect(await log.listSince({ connection: "c2" }, at("08:00"))).toHaveLength(0);
  });
});
