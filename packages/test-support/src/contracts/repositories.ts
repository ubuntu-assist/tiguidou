/*
 * Repository contract tests: one suite, run against the in-memory fakes (src/contracts/in-memory.test.ts) and the
 * Drizzle repositories on Postgres (packages/db), so the fakes the acceptance tests rely on can never behave
 * differently from real storage. A behaviour belongs here as soon as a use case depends on it.
 */
import type {
  Candidate,
  CandidateId,
  CandidateRepository,
  Consent,
  ConsentRepository,
  OtpChallenge,
  OtpChallengeId,
  OtpChallengeRepository,
  OtpRequest,
  OtpRequestLog,
  PhoneE164,
  Session,
  SessionId,
  SessionRepository,
} from "@tiguidou/domain";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

export interface Repositories {
  readonly candidates: CandidateRepository;
  readonly consents: ConsentRepository;
  readonly challenges: OtpChallengeRepository;
  readonly requests: OtpRequestLog;
  readonly sessions: SessionRepository;
}

/** Empty repositories for one test, and how to throw them away (e.g. roll back the test's transaction). */
export interface RepositoryHarness {
  open(): Promise<{ readonly repositories: Repositories; close(): Promise<void> }>;
}

const AICHA = "+237690000001" as PhoneE164;
const KOFFI = "+2250700000002" as PhoneE164;
const T0 = new Date("2026-03-02T10:00:00Z");
const at = (minutes: number) => new Date(T0.getTime() + minutes * 60_000);

function candidate(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: "cand-aicha" as CandidateId,
    phone: AICHA,
    country: "CM",
    displayName: null,
    targetExam: null,
    targetNclc: null,
    createdAt: T0,
    ...overrides,
  };
}

function challenge(overrides: Partial<OtpChallenge> = {}): OtpChallenge {
  return {
    id: "otp-1" as OtpChallengeId,
    phone: AICHA,
    codeHash: "hash-100001",
    channel: "whatsapp",
    createdAt: T0,
    expiresAt: at(5),
    wrongAttempts: 0,
    status: "active",
    lockedUntil: null,
    ...overrides,
  };
}

function request(overrides: Partial<OtpRequest> = {}): OtpRequest {
  return { phone: AICHA, connection: "conn-a", channel: "whatsapp", at: T0, ...overrides };
}

function session(overrides: Partial<Session> = {}): Session {
  return {
    id: "sess-1" as SessionId,
    tokenHash: "sha256-token-1",
    candidateId: "cand-aicha" as CandidateId,
    createdAt: T0,
    expiresAt: at(60),
    ...overrides,
  };
}

export function describeRepositoryContracts(name: string, harness: RepositoryHarness): void {
  describe(`repository contracts: ${name}`, () => {
    let repos: Repositories;
    let close: () => Promise<void>;

    beforeEach(async () => {
      const opened = await harness.open();
      repos = opened.repositories;
      close = () => opened.close();
    });
    afterEach(async () => {
      await close();
    });

    describe("CandidateRepository", () => {
      it("finds a saved candidate by id and by phone, null fields included", async () => {
        await repos.candidates.save(candidate());
        expect(await repos.candidates.findById("cand-aicha" as CandidateId)).toEqual(candidate());
        expect(await repos.candidates.findByPhone(AICHA)).toEqual(candidate());
      });

      it("keeps a completed profile", async () => {
        const complete = candidate({ displayName: "Aïcha", targetExam: "TCF_CANADA", targetNclc: 9 });
        await repos.candidates.save(complete);
        expect(await repos.candidates.findById(complete.id)).toEqual(complete);
      });

      it("answers null for an unknown candidate", async () => {
        expect(await repos.candidates.findById("nobody" as CandidateId)).toBeNull();
        expect(await repos.candidates.findByPhone(KOFFI)).toBeNull();
      });

      it("replaces a candidate saved again with the same id", async () => {
        await repos.candidates.save(candidate());
        await repos.candidates.save(candidate({ displayName: "Aïcha", country: "CI" }));
        expect(await repos.candidates.findByPhone(AICHA)).toEqual(
          candidate({ displayName: "Aïcha", country: "CI" }),
        );
      });

      it("refuses a second candidate with the same phone", async () => {
        await repos.candidates.save(candidate());
        await expect(repos.candidates.save(candidate({ id: "cand-other" as CandidateId }))).rejects.toThrow();
      });
    });

    describe("ConsentRepository", () => {
      const consent = (overrides: Partial<Consent> = {}): Consent => ({
        candidateId: "cand-aicha" as CandidateId,
        kind: "voice_recording",
        textVersion: "voice-v1",
        grantedAt: T0,
        revokedAt: null,
        ...overrides,
      });

      beforeEach(async () => {
        await repos.candidates.save(candidate());
      });

      it("finds the granted consent of a kind", async () => {
        await repos.consents.save(consent());
        expect(await repos.consents.findActive(consent().candidateId, "voice_recording")).toEqual(consent());
        expect(await repos.consents.findActive(consent().candidateId, "marketing")).toBeNull();
      });

      it("forgets a revoked consent: saving it again with revokedAt replaces it", async () => {
        await repos.consents.save(consent());
        await repos.consents.save(consent({ revokedAt: at(10) }));
        expect(await repos.consents.findActive(consent().candidateId, "voice_recording")).toBeNull();
      });

      it("returns the most recently granted consent", async () => {
        await repos.consents.save(consent({ grantedAt: at(30), textVersion: "voice-v2" }));
        await repos.consents.save(consent({ grantedAt: at(0), textVersion: "voice-v1" }));
        expect(await repos.consents.findActive(consent().candidateId, "voice_recording")).toEqual(
          consent({ grantedAt: at(30), textVersion: "voice-v2" }),
        );
      });
    });

    describe("OtpChallengeRepository", () => {
      it("finds a saved challenge by id, lockout included", async () => {
        const locked = challenge({ status: "invalidated", wrongAttempts: 5, lockedUntil: at(15) });
        await repos.challenges.save(locked);
        expect(await repos.challenges.findById(locked.id)).toEqual(locked);
        expect(await repos.challenges.findById("otp-unknown" as OtpChallengeId)).toBeNull();
      });

      it("finds the latest challenge of a phone by creation time, whatever the saving order", async () => {
        await repos.challenges.save(challenge({ id: "otp-2" as OtpChallengeId, createdAt: at(2) }));
        await repos.challenges.save(challenge({ id: "otp-1" as OtpChallengeId, createdAt: at(0) }));
        await repos.challenges.save(
          challenge({ id: "otp-k" as OtpChallengeId, phone: KOFFI, createdAt: at(9) }),
        );
        expect((await repos.challenges.findLatest(AICHA))?.id).toBe("otp-2");
        expect(await repos.challenges.findLatest("+237690000099" as PhoneE164)).toBeNull();
      });

      it("replaces a challenge saved again with the same id", async () => {
        await repos.challenges.save(challenge());
        await repos.challenges.save(challenge({ status: "consumed", wrongAttempts: 2 }));
        expect(await repos.challenges.findLatest(AICHA)).toEqual(
          challenge({ status: "consumed", wrongAttempts: 2 }),
        );
      });

      it("finds the most recent challenge of the phone with a code hash", async () => {
        await repos.challenges.save(challenge({ id: "otp-1" as OtpChallengeId, status: "replaced" }));
        await repos.challenges.save(
          challenge({ id: "otp-2" as OtpChallengeId, createdAt: at(1), codeHash: "hash-other" }),
        );
        await repos.challenges.save(challenge({ id: "otp-3" as OtpChallengeId, createdAt: at(2) }));
        expect((await repos.challenges.findByCodeHash(AICHA, "hash-100001"))?.id).toBe("otp-3");
        expect(await repos.challenges.findByCodeHash(KOFFI, "hash-100001")).toBeNull();
      });

      it("deletes the challenges expired at or before an instant, keeping those that still lock the phone", async () => {
        await repos.challenges.save(challenge({ id: "expired" as OtpChallengeId, expiresAt: at(5) }));
        await repos.challenges.save(challenge({ id: "valid" as OtpChallengeId, expiresAt: at(6) }));
        await repos.challenges.save(
          challenge({ id: "locking" as OtpChallengeId, status: "invalidated", lockedUntil: at(15) }),
        );
        await repos.challenges.save(
          challenge({ id: "unlocked" as OtpChallengeId, status: "invalidated", lockedUntil: at(5) }),
        );
        expect(await repos.challenges.deleteSettled(at(5))).toBe(2);
        expect(await repos.challenges.findById("expired" as OtpChallengeId)).toBeNull();
        expect(await repos.challenges.findById("unlocked" as OtpChallengeId)).toBeNull();
        expect(await repos.challenges.findById("valid" as OtpChallengeId)).not.toBeNull();
        expect(await repos.challenges.findById("locking" as OtpChallengeId)).not.toBeNull();
        expect(await repos.challenges.deleteSettled(at(15))).toBe(2);
      });
    });

    describe("OtpRequestLog", () => {
      it("lists a phone's requests strictly after an instant, oldest first", async () => {
        await repos.requests.record(request({ at: at(30) }));
        await repos.requests.record(request({ at: at(0) }));
        await repos.requests.record(request({ at: at(10), channel: "sms" }));
        await repos.requests.record(request({ at: at(20), phone: KOFFI }));
        expect(await repos.requests.listSince({ phone: AICHA }, at(0))).toEqual([
          request({ at: at(10), channel: "sms" }),
          request({ at: at(30) }),
        ]);
      });

      it("lists a connection's requests whatever the phone", async () => {
        await repos.requests.record(request({ at: at(1) }));
        await repos.requests.record(request({ at: at(2), phone: KOFFI }));
        await repos.requests.record(request({ at: at(3), connection: "conn-b" }));
        const listed = await repos.requests.listSince({ connection: "conn-a" }, at(0));
        expect(listed.map((r) => r.phone)).toEqual([AICHA, KOFFI]);
      });

      it("deletes the requests made at or before an instant", async () => {
        await repos.requests.record(request({ at: at(0) }));
        await repos.requests.record(request({ at: at(60) }));
        await repos.requests.record(request({ at: at(61) }));
        expect(await repos.requests.deleteUpTo(at(60))).toBe(2);
        expect(await repos.requests.listSince({ phone: AICHA }, at(-1))).toEqual([request({ at: at(61) })]);
      });
    });

    describe("SessionRepository", () => {
      beforeEach(async () => {
        await repos.candidates.save(candidate());
      });

      it("finds a saved session by its token hash", async () => {
        await repos.sessions.save(session());
        expect(await repos.sessions.findByTokenHash("sha256-token-1")).toEqual(session());
        expect(await repos.sessions.findByTokenHash("sha256-unknown")).toBeNull();
      });

      it("extends a session saved again with the same id", async () => {
        await repos.sessions.save(session());
        await repos.sessions.save(session({ expiresAt: at(120) }));
        expect((await repos.sessions.findByTokenHash("sha256-token-1"))?.expiresAt).toEqual(at(120));
      });

      it("refuses a second session with the same token hash", async () => {
        await repos.sessions.save(session());
        await expect(repos.sessions.save(session({ id: "sess-2" as SessionId }))).rejects.toThrow();
      });

      it("deletes a session", async () => {
        await repos.sessions.save(session());
        await repos.sessions.delete(session().id);
        expect(await repos.sessions.findByTokenHash("sha256-token-1")).toBeNull();
      });

      it("deletes the sessions expired at or before an instant", async () => {
        await repos.sessions.save(session({ id: "s1" as SessionId, tokenHash: "h1", expiresAt: at(60) }));
        await repos.sessions.save(session({ id: "s2" as SessionId, tokenHash: "h2", expiresAt: at(61) }));
        expect(await repos.sessions.deleteExpired(at(60))).toBe(1);
        expect(await repos.sessions.findByTokenHash("h1")).toBeNull();
        expect(await repos.sessions.findByTokenHash("h2")).not.toBeNull();
      });
    });
  });
}
