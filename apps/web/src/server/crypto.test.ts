import { describe, expect, it } from "vitest";

import {
  constantTimeEqual,
  DailySaltedConnectionKeys,
  HmacSecretHasher,
  randomToken,
  SecureCodeGenerator,
} from "./crypto";

describe("SecureCodeGenerator", () => {
  it("gives six digits", () => {
    const codes = new SecureCodeGenerator();
    for (let i = 0; i < 200; i += 1) expect(codes.next()).toMatch(/^\d{6}$/);
  });
});

describe("HmacSecretHasher", () => {
  it("is keyed: the same code hashes differently under another pepper", () => {
    const a = new HmacSecretHasher("pepper-a".repeat(4));
    const b = new HmacSecretHasher("pepper-b".repeat(4));
    expect(a.hash("123456")).not.toBe(b.hash("123456"));
    expect(a.hash("123456")).not.toContain("123456");
  });

  it("matches the right code only", () => {
    const hasher = new HmacSecretHasher("k".repeat(32));
    const hash = hasher.hash("123456");
    expect(hasher.matches("123456", hash)).toBe(true);
    expect(hasher.matches("123457", hash)).toBe(false);
    expect(hasher.matches("123456", "short")).toBe(false);
  });
});

describe("constantTimeEqual and randomToken", () => {
  it("compares strings of any length", () => {
    expect(constantTimeEqual("abc", "abc")).toBe(true);
    expect(constantTimeEqual("abc", "abd")).toBe(false);
    expect(constantTimeEqual("abc", "abcd")).toBe(false);
  });

  it("gives distinct 256-bit tokens", () => {
    expect(randomToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(randomToken());
  });
});

describe("DailySaltedConnectionKeys", () => {
  it("never contains the address, is stable within a day and changes the next day", () => {
    const keys = new DailySaltedConnectionKeys();
    const monday = new Date("2027-03-01T09:00:00Z");
    const key = keys.keyFor("196.200.1.2", monday);
    expect(key).not.toContain("196");
    expect(keys.keyFor("196.200.1.2", new Date("2027-03-01T23:59:00Z"))).toBe(key);
    expect(keys.keyFor("196.200.1.3", monday)).not.toBe(key);
    expect(keys.keyFor("196.200.1.2", new Date("2027-03-02T00:00:00Z"))).not.toBe(key);
  });
});
