import type { CandidateId } from "@tiguidou/domain";
import { describe, expect, it } from "vitest";

import { SessionStore } from "./sessions";

const aicha = "candidate-1" as CandidateId;
const day = (n: number) => new Date(Date.UTC(2027, 2, 1 + n, 9));

describe("SessionStore", () => {
  it("reads the candidate back from the cookie it issued", () => {
    const store = new SessionStore("s".repeat(32));
    const cookie = store.open(aicha, day(0));
    expect(store.read(cookie, day(0))).toBe(aicha);
  });

  it("refuses a forged or tampered cookie", () => {
    const store = new SessionStore("s".repeat(32));
    const cookie = store.open(aicha, day(0));
    const [token] = cookie.split(".");
    expect(store.read(`${token ?? ""}.forged`, day(0))).toBeNull();
    expect(store.read(token ?? "", day(0))).toBeNull();
    expect(store.read(new SessionStore("t".repeat(32)).open(aicha, day(0)), day(0))).toBeNull();
    expect(store.read(undefined, day(0))).toBeNull();
  });

  it("expires 30 days after the last use (sliding)", () => {
    const store = new SessionStore("s".repeat(32));
    const cookie = store.open(aicha, day(0));
    expect(store.read(cookie, day(29))).toBe(aicha); // extends to day 59
    expect(store.read(cookie, day(58))).toBe(aicha);
    const idle = store.open(aicha, day(0));
    expect(store.read(idle, day(30))).toBeNull();
  });

  it("rotates at sign-in: the previous session is closed", () => {
    const store = new SessionStore("s".repeat(32));
    const before = store.open(aicha, day(0));
    const after = store.open(aicha, day(1), before);
    expect(after).not.toBe(before);
    expect(store.read(before, day(1))).toBeNull();
    expect(store.read(after, day(1))).toBe(aicha);
  });
});
