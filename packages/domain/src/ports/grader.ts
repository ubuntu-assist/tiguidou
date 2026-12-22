import type { AudioFeatures, RecitationSignal } from "../model/audio";
import type { CriteriaRatings } from "../model/criteria";
import type { TargetExam, TaskCode } from "../model/exam";
import type { AttemptId } from "../model/ids";
import type { Result } from "../result";
import type { TranscriptTurn } from "./examiner-model";

export interface OralGradingInput {
  readonly attemptId: AttemptId;
  readonly exam: TargetExam;
  readonly taskCode: TaskCode;
  readonly transcript: readonly TranscriptTurn[];
  readonly audioFeatures: AudioFeatures | null;
  readonly recitation: RecitationSignal | null;
}

export interface WritingGradingInput {
  readonly attemptId: AttemptId;
  readonly exam: TargetExam;
  readonly taskCode: TaskCode;
  readonly text: string;
}

export type GraderError =
  /** The output did not match the schema, or a rating had no evidence (after the one retry, docs/05). */
  { readonly kind: "invalid_output"; readonly detail: string } | { readonly kind: "unavailable" };

/** One call = one grader sample. The domain takes the median band over several samples. */
export interface Grader {
  gradeOral(input: OralGradingInput): Promise<Result<CriteriaRatings, GraderError>>;
  gradeWriting(input: WritingGradingInput): Promise<Result<CriteriaRatings, GraderError>>;
}
