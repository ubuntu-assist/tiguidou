import type { CandidateId, EntitlementId, PaymentId } from "./ids";
import type { Money } from "./money";

/** Products sold as Mobile Money micro-passes (docs/08). */
export type ProductCode = "PASS_7J" | "PASS_30J";

export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED" | "EXPIRED" | "REFUNDED";

export interface Payment {
  readonly id: PaymentId;
  readonly candidateId: CandidateId;
  readonly product: ProductCode;
  readonly amount: Money;
  readonly status: PaymentStatus;
  readonly idempotencyKey: string;
  /** The aggregator's reference, known once the checkout is created. Unique: webhooks are deduplicated on it. */
  readonly providerRef: string | null;
  readonly createdAt: Date;
  readonly confirmedAt: Date | null;
}

/** What a pass unlocks, valid from/to (docs/02 « Droit d'accès »). */
export interface Entitlement {
  readonly id: EntitlementId;
  readonly candidateId: CandidateId;
  readonly product: ProductCode;
  readonly paymentId: PaymentId;
  readonly validFrom: Date;
  readonly validTo: Date;
}
