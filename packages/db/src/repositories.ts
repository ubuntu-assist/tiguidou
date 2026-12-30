/*
 * Drizzle implementations of the domain ports. Their behaviour is pinned by the shared repository contract tests
 * (@tiguidou/test-support/contracts), which the in-memory fakes pass too.
 */
import type {
  Candidate,
  CandidateId,
  CandidateRepository,
  Consent,
  ConsentKind,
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
import { and, asc, desc, eq, gt, isNull, lte, or } from "drizzle-orm";

import type { Database } from "./client";
import { candidates, consents, otpChallenges, otpRequests, sessions } from "./schema";

const first = <T>(rows: readonly T[]): T | null => rows[0] ?? null;

/** The columns an upsert rewrites: everything but the primary key. */
function withoutId<T extends { readonly id: unknown }>(row: T): Omit<T, "id"> {
  return Object.fromEntries(Object.entries(row).filter(([column]) => column !== "id")) as Omit<T, "id">;
}

export class DrizzleCandidateRepository implements CandidateRepository {
  constructor(private readonly db: Database) {}

  async findById(id: CandidateId): Promise<Candidate | null> {
    return first(await this.db.select().from(candidates).where(eq(candidates.id, id)));
  }

  async findByPhone(phone: PhoneE164): Promise<Candidate | null> {
    return first(await this.db.select().from(candidates).where(eq(candidates.phone, phone)));
  }

  async save(candidate: Candidate): Promise<void> {
    await this.db
      .insert(candidates)
      .values(candidate)
      .onConflictDoUpdate({ target: candidates.id, set: withoutId(candidate) });
  }
}

export class DrizzleConsentRepository implements ConsentRepository {
  constructor(private readonly db: Database) {}

  async findActive(candidateId: CandidateId, kind: ConsentKind): Promise<Consent | null> {
    return first(
      await this.db
        .select()
        .from(consents)
        .where(
          and(eq(consents.candidateId, candidateId), eq(consents.kind, kind), isNull(consents.revokedAt)),
        )
        .orderBy(desc(consents.grantedAt))
        .limit(1),
    );
  }

  async save(consent: Consent): Promise<void> {
    await this.db
      .insert(consents)
      .values(consent)
      .onConflictDoUpdate({
        target: [consents.candidateId, consents.kind, consents.grantedAt],
        set: { textVersion: consent.textVersion, revokedAt: consent.revokedAt },
      });
  }
}

export class DrizzleOtpChallengeRepository implements OtpChallengeRepository {
  constructor(private readonly db: Database) {}

  async findLatest(phone: PhoneE164): Promise<OtpChallenge | null> {
    return first(
      await this.db
        .select()
        .from(otpChallenges)
        .where(eq(otpChallenges.phone, phone))
        .orderBy(desc(otpChallenges.createdAt))
        .limit(1),
    );
  }

  async findById(id: OtpChallengeId): Promise<OtpChallenge | null> {
    return first(await this.db.select().from(otpChallenges).where(eq(otpChallenges.id, id)));
  }

  async findByCodeHash(phone: PhoneE164, codeHash: string): Promise<OtpChallenge | null> {
    return first(
      await this.db
        .select()
        .from(otpChallenges)
        .where(and(eq(otpChallenges.phone, phone), eq(otpChallenges.codeHash, codeHash)))
        .orderBy(desc(otpChallenges.createdAt))
        .limit(1),
    );
  }

  async save(challenge: OtpChallenge): Promise<void> {
    await this.db
      .insert(otpChallenges)
      .values(challenge)
      .onConflictDoUpdate({ target: otpChallenges.id, set: withoutId(challenge) });
  }

  async deleteSettled(instant: Date): Promise<number> {
    const result = await this.db
      .delete(otpChallenges)
      .where(
        and(
          lte(otpChallenges.expiresAt, instant),
          or(isNull(otpChallenges.lockedUntil), lte(otpChallenges.lockedUntil, instant)),
        ),
      );
    return result.rowCount ?? 0;
  }
}

export class DrizzleOtpRequestLog implements OtpRequestLog {
  constructor(private readonly db: Database) {}

  async record(request: OtpRequest): Promise<void> {
    await this.db.insert(otpRequests).values({
      phone: request.phone,
      ipHash: request.connection,
      channel: request.channel,
      requestedAt: request.at,
    });
  }

  async listSince(
    filter: { readonly phone: PhoneE164 } | { readonly connection: string },
    since: Date,
  ): Promise<readonly OtpRequest[]> {
    const who =
      "phone" in filter ? eq(otpRequests.phone, filter.phone) : eq(otpRequests.ipHash, filter.connection);
    const rows = await this.db
      .select()
      .from(otpRequests)
      .where(and(who, gt(otpRequests.requestedAt, since)))
      .orderBy(asc(otpRequests.requestedAt), asc(otpRequests.seq));
    return rows.map((row) => ({
      phone: row.phone,
      connection: row.ipHash,
      channel: row.channel,
      at: row.requestedAt,
    }));
  }

  async deleteUpTo(instant: Date): Promise<number> {
    const result = await this.db.delete(otpRequests).where(lte(otpRequests.requestedAt, instant));
    return result.rowCount ?? 0;
  }
}

export class DrizzleSessionRepository implements SessionRepository {
  constructor(private readonly db: Database) {}

  async findByTokenHash(tokenHash: string): Promise<Session | null> {
    return first(await this.db.select().from(sessions).where(eq(sessions.tokenHash, tokenHash)));
  }

  async save(session: Session): Promise<void> {
    await this.db
      .insert(sessions)
      .values(session)
      .onConflictDoUpdate({ target: sessions.id, set: withoutId(session) });
  }

  async delete(id: SessionId): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.id, id));
  }

  async deleteExpired(instant: Date): Promise<number> {
    const result = await this.db.delete(sessions).where(lte(sessions.expiresAt, instant));
    return result.rowCount ?? 0;
  }
}

/** Every repository on one database (or one transaction). */
export function drizzleRepositories(db: Database) {
  return {
    candidates: new DrizzleCandidateRepository(db),
    consents: new DrizzleConsentRepository(db),
    challenges: new DrizzleOtpChallengeRepository(db),
    requests: new DrizzleOtpRequestLog(db),
    sessions: new DrizzleSessionRepository(db),
  };
}
