import type { Country } from "./country";
import type { TargetExam } from "./exam";
import type { CandidateId } from "./ids";
import type { NclcLevel } from "./nclc";
import type { PhoneE164 } from "./phone";

export interface Candidate {
  readonly id: CandidateId;
  readonly phone: PhoneE164;
  readonly country: Country;
  /** Null until onboarding, which is required before the diagnostic (auth-telephone.feature). */
  readonly displayName: string | null;
  readonly targetExam: TargetExam | null;
  readonly targetNclc: NclcLevel | null;
  readonly createdAt: Date;
}
