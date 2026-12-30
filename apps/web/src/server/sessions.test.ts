import type { CandidateId } from "@tiguidou/domain";
import { FakeIdGenerator, InMemorySessionRepository } from "@tiguidou/test-support/fakes";
import { describe, expect, it } from "vitest";

import { hashSessionToken, SessionStore } from "./sessions";

const aicha = "candidate-1" as CandidateId;
const day = (n: number) => new Date(Date.UTC(2027, 2, 1 + n, 9));

function store(secret = "s".repeat(32)) {
  const repository = new InMemorySessionRepository();
  return { repository, sessions: new SessionStore(repository, new FakeIdGenerator(), secret) };
}

describe("SessionStore", () => {
  it("reads the candidate back from the cookie it issued", async () => {
    const { sessions } = store();
    const cookie = await sessions.open(aicha, day(0));
    expect(await sessions.read(cookie, day(0))).toBe(aicha);
  });

  it("stores only the SHA-256 hash of the 32-byte token, never the token", async () => {
    const { repository, sessions } = store();
    const cookie = await sessions.open(aicha, day(0));
    const [token = ""] = cookie.split(".");
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    const [stored] = repository.all();
    expect(stored?.tokenHash).toBe(hashSessionToken(token));
    expect(JSON.stringify(repository.all())).not.toContain(token);
  });

  it("refuses a forged or tampered cookie", async () => {
    const { sessions } = store();
    const cookie = await sessions.open(aicha, day(0));
    const [token = ""] = cookie.split(".");
    expect(await sessions.read(`${token}.forged`, day(0))).toBeNull();
    expect(await sessions.read(token, day(0))).toBeNull();
    const other = store("t".repeat(32)).sessions;
    expect(await sessions.read(await other.open(aicha, day(0)), day(0))).toBeNull();
    expect(await sessions.read(undefined, day(0))).toBeNull();
  });

  it("expires 30 days after the last use (sliding), and forgets an expired session", async () => {
    const { repository, sessions } = store();
    const cookie = await sessions.open(aicha, day(0));
    expect(await sessions.read(cookie, day(29))).toBe(aicha); // extends to day 59
    expect(await sessions.read(cookie, day(58))).toBe(aicha);
    const idle = await sessions.open(aicha, day(0));
    expect(await sessions.read(idle, day(30))).toBeNull();
    expect(repository.all()).toHaveLength(1);
  });

  it("rotates at sign-in: the previous session is closed", async () => {
    const { sessions } = store();
    const before = await sessions.open(aicha, day(0));
    const after = await sessions.open(aicha, day(1), before);
    expect(after).not.toBe(before);
    expect(await sessions.read(before, day(1))).toBeNull();
    expect(await sessions.read(after, day(1))).toBe(aicha);
  });
});
