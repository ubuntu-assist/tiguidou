import type { Attempt } from "../model/attempt";
import type { Candidate } from "../model/candidate";
import type { Consent, ConsentKind } from "../model/consent";
import type { Evaluation } from "../model/evaluation";
import type { AttemptId, CandidateId, EvaluationId, PaymentId, SessionId } from "../model/ids";
import type { Entitlement, Payment } from "../model/payment";
import type { PhoneE164 } from "../model/phone";
import type { Session } from "../model/session";

/** `save` inserts or replaces by id. A phone belongs to one candidate: saving another id with it is refused. */
export interface CandidateRepository {
  findById(id: CandidateId): Promise<Candidate | null>;
  findByPhone(phone: PhoneE164): Promise<Candidate | null>;
  save(candidate: Candidate): Promise<void>;
}

export interface AttemptRepository {
  findById(id: AttemptId): Promise<Attempt | null>;
  listByCandidate(candidateId: CandidateId): Promise<readonly Attempt[]>;
  save(attempt: Attempt): Promise<void>;
}

export interface EvaluationRepository {
  findById(id: EvaluationId): Promise<Evaluation | null>;
  findByAttempt(attemptId: AttemptId): Promise<Evaluation | null>;
  save(evaluation: Evaluation): Promise<void>;
}

export interface EntitlementRepository {
  listByCandidate(candidateId: CandidateId): Promise<readonly Entitlement[]>;
  save(entitlement: Entitlement): Promise<void>;
}

export interface PaymentRepository {
  findById(id: PaymentId): Promise<Payment | null>;
  findByProviderRef(providerRef: string): Promise<Payment | null>;
  listByCandidate(candidateId: CandidateId): Promise<readonly Payment[]>;
  save(payment: Payment): Promise<void>;
}

/** A consent is identified by candidate, kind and grant instant; `save` inserts or replaces it. */
export interface ConsentRepository {
  /** The candidate's most recently granted, not revoked consent of this kind, if any. */
  findActive(candidateId: CandidateId, kind: ConsentKind): Promise<Consent | null>;
  save(consent: Consent): Promise<void>;
}

/** `save` inserts or replaces by id; the token hash is unique. */
export interface SessionRepository {
  findByTokenHash(tokenHash: string): Promise<Session | null>;
  save(session: Session): Promise<void>;
  delete(id: SessionId): Promise<void>;
  /** Deletes the sessions expired at or before `instant`. Returns how many were deleted. */
  deleteExpired(instant: Date): Promise<number>;
}
