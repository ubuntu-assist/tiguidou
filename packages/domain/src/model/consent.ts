import type { CandidateId } from "./ids";

/** Consents a candidate gives (docs/10): voice recording before the first oral, then two optional ones. */
export type ConsentKind = "voice_recording" | "calibration_use" | "marketing";

/** A granted consent, recorded with the version of the text the candidate accepted. */
export interface Consent {
  readonly candidateId: CandidateId;
  readonly kind: ConsentKind;
  readonly textVersion: string;
  readonly grantedAt: Date;
  /** Set when the candidate revokes it; an accepted consent lasts until then. */
  readonly revokedAt: Date | null;
}
