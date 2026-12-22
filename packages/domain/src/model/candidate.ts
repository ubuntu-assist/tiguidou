import type { Country } from "./country";
import type { TargetExam } from "./exam";
import type { CandidateId } from "./ids";
import type { NclcLevel } from "./nclc";
import type { PhoneE164 } from "./phone";

export interface Candidate {
  readonly id: CandidateId;
  readonly phone: PhoneE164;
  readonly country: Country;
  readonly displayName: string;
  readonly targetExam: TargetExam;
  readonly targetNclc: NclcLevel;
  readonly createdAt: Date;
}
