import type {
  Attempt,
  AttemptId,
  AttemptRepository,
  Candidate,
  CandidateId,
  CandidateRepository,
  Consent,
  ConsentKind,
  ConsentRepository,
  Entitlement,
  EntitlementRepository,
  Evaluation,
  EvaluationId,
  EvaluationRepository,
  Payment,
  PaymentId,
  PaymentRepository,
  PhoneE164,
  Session,
  SessionId,
  SessionRepository,
} from "@tiguidou/domain";

/**
 * Rows keyed by id, copied on the way in and out so a caller can never change a stored row by mutating an object
 * (as with a real database).
 */
class InMemoryTable<Id extends string, Row extends { readonly id: Id }> {
  readonly #rows = new Map<Id, Row>();

  save(row: Row): void {
    this.#rows.set(row.id, structuredClone(row));
  }

  get(id: Id): Row | null {
    const row = this.#rows.get(id);
    return row === undefined ? null : structuredClone(row);
  }

  find(predicate: (row: Row) => boolean): Row | null {
    for (const row of this.#rows.values()) {
      if (predicate(row)) return structuredClone(row);
    }
    return null;
  }

  filter(predicate: (row: Row) => boolean): Row[] {
    return [...this.#rows.values()].filter(predicate).map((row) => structuredClone(row));
  }

  all(): Row[] {
    return this.filter(() => true);
  }

  delete(id: Id): void {
    this.#rows.delete(id);
  }
}

export class InMemoryCandidateRepository implements CandidateRepository {
  readonly #table = new InMemoryTable<CandidateId, Candidate>();

  findById(id: CandidateId): Promise<Candidate | null> {
    return Promise.resolve(this.#table.get(id));
  }

  findByPhone(phone: PhoneE164): Promise<Candidate | null> {
    return Promise.resolve(this.#table.find((candidate) => candidate.phone === phone));
  }

  save(candidate: Candidate): Promise<void> {
    // Same rule as the unique index on candidates.phone_e164.
    const owner = this.#table.find((row) => row.phone === candidate.phone);
    if (owner !== null && owner.id !== candidate.id) {
      return Promise.reject(new Error(`phone already belongs to another candidate: ${candidate.phone}`));
    }
    this.#table.save(candidate);
    return Promise.resolve();
  }

  all(): Candidate[] {
    return this.#table.all();
  }
}

export class InMemoryAttemptRepository implements AttemptRepository {
  readonly #table = new InMemoryTable<AttemptId, Attempt>();

  findById(id: AttemptId): Promise<Attempt | null> {
    return Promise.resolve(this.#table.get(id));
  }

  listByCandidate(candidateId: CandidateId): Promise<readonly Attempt[]> {
    return Promise.resolve(this.#table.filter((attempt) => attempt.candidateId === candidateId));
  }

  save(attempt: Attempt): Promise<void> {
    this.#table.save(attempt);
    return Promise.resolve();
  }

  all(): Attempt[] {
    return this.#table.all();
  }
}

export class InMemoryEvaluationRepository implements EvaluationRepository {
  readonly #table = new InMemoryTable<EvaluationId, Evaluation>();

  findById(id: EvaluationId): Promise<Evaluation | null> {
    return Promise.resolve(this.#table.get(id));
  }

  findByAttempt(attemptId: AttemptId): Promise<Evaluation | null> {
    return Promise.resolve(this.#table.find((evaluation) => evaluation.attemptId === attemptId));
  }

  save(evaluation: Evaluation): Promise<void> {
    this.#table.save(evaluation);
    return Promise.resolve();
  }

  all(): Evaluation[] {
    return this.#table.all();
  }
}

export class InMemoryEntitlementRepository implements EntitlementRepository {
  readonly #table = new InMemoryTable<Entitlement["id"], Entitlement>();

  listByCandidate(candidateId: CandidateId): Promise<readonly Entitlement[]> {
    return Promise.resolve(this.#table.filter((entitlement) => entitlement.candidateId === candidateId));
  }

  save(entitlement: Entitlement): Promise<void> {
    this.#table.save(entitlement);
    return Promise.resolve();
  }

  all(): Entitlement[] {
    return this.#table.all();
  }
}

export class InMemoryPaymentRepository implements PaymentRepository {
  readonly #table = new InMemoryTable<PaymentId, Payment>();

  findById(id: PaymentId): Promise<Payment | null> {
    return Promise.resolve(this.#table.get(id));
  }

  findByProviderRef(providerRef: string): Promise<Payment | null> {
    return Promise.resolve(this.#table.find((payment) => payment.providerRef === providerRef));
  }

  listByCandidate(candidateId: CandidateId): Promise<readonly Payment[]> {
    return Promise.resolve(this.#table.filter((payment) => payment.candidateId === candidateId));
  }

  save(payment: Payment): Promise<void> {
    this.#table.save(payment);
    return Promise.resolve();
  }

  all(): Payment[] {
    return this.#table.all();
  }
}

export class InMemoryConsentRepository implements ConsentRepository {
  readonly #consents: Consent[] = [];

  findActive(candidateId: CandidateId, kind: ConsentKind): Promise<Consent | null> {
    const consent = this.#consents
      .filter((c) => c.candidateId === candidateId && c.kind === kind && c.revokedAt === null)
      .sort((a, b) => a.grantedAt.getTime() - b.grantedAt.getTime())
      .at(-1);
    return Promise.resolve(consent === undefined ? null : structuredClone(consent));
  }

  save(consent: Consent): Promise<void> {
    const index = this.#consents.findIndex(
      (existing) =>
        existing.candidateId === consent.candidateId &&
        existing.kind === consent.kind &&
        existing.grantedAt.getTime() === consent.grantedAt.getTime(),
    );
    if (index >= 0) this.#consents.splice(index, 1, structuredClone(consent));
    else this.#consents.push(structuredClone(consent));
    return Promise.resolve();
  }

  all(): Consent[] {
    return this.#consents.map((consent) => structuredClone(consent));
  }
}

export class InMemorySessionRepository implements SessionRepository {
  readonly #table = new InMemoryTable<SessionId, Session>();

  findByTokenHash(tokenHash: string): Promise<Session | null> {
    return Promise.resolve(this.#table.find((session) => session.tokenHash === tokenHash));
  }

  save(session: Session): Promise<void> {
    // Same rule as the unique index on sessions.token_hash.
    const owner = this.#table.find((row) => row.tokenHash === session.tokenHash);
    if (owner !== null && owner.id !== session.id) {
      return Promise.reject(new Error("token hash already used by another session"));
    }
    this.#table.save(session);
    return Promise.resolve();
  }

  delete(id: SessionId): Promise<void> {
    this.#table.delete(id);
    return Promise.resolve();
  }

  deleteExpired(instant: Date): Promise<number> {
    const expired = this.#table.filter((session) => session.expiresAt.getTime() <= instant.getTime());
    for (const session of expired) this.#table.delete(session.id);
    return Promise.resolve(expired.length);
  }

  all(): Session[] {
    return this.#table.all();
  }
}
