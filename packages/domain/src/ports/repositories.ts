import type { Attempt } from "../model/attempt";
import type { Candidate } from "../model/candidate";
import type { Consent, ConsentKind } from "../model/consent";
import type { Evaluation } from "../model/evaluation";
import type { AttemptId, CandidateId, EvaluationId, PaymentId } from "../model/ids";
import type { Entitlement, Payment } from "../model/payment";
import type { PhoneE164 } from "../model/phone";

/** `save` inserts or replaces by id. */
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

export interface ConsentRepository {
  /** The candidate's granted, not revoked consent of this kind, if any. */
  findActive(candidateId: CandidateId, kind: ConsentKind): Promise<Consent | null>;
  save(consent: Consent): Promise<void>;
}
