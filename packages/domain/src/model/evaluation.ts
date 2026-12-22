import type { CriteriaRatings } from "./criteria";
import type { Skill, TargetExam, TaskCode } from "./exam";
import type { AttemptId, EvaluationId } from "./ids";
import type { NclcLevel, NclcRange } from "./nclc";

export type Confidence = "indicative" | "low" | "medium" | "high";

/** What an Evaluation always carries (docs/02 § Domain invariants). */
export interface Evaluation {
  readonly id: EvaluationId;
  readonly attemptId: AttemptId;
  readonly exam: TargetExam;
  readonly skill: Skill;
  readonly taskCode: TaskCode;
  readonly criteria: CriteriaRatings["criteria"];
  readonly rawScore: number;
  readonly nclc: NclcLevel;
  readonly nclcRange: NclcRange;
  readonly confidence: Confidence;
  readonly recitationScore: number | null;
  readonly modelId: string;
  readonly promptVersion: number;
  readonly calibrationVersion: number;
  readonly calibrationProvisional: boolean;
  readonly specVersion: string;
  readonly createdAt: Date;
}
