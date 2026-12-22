import type { TargetExam, TaskCode } from "../model/exam";
import type { AttemptId } from "../model/ids";

export interface TranscriptTurn {
  readonly speaker: "examiner" | "candidate";
  readonly text: string;
}

/** Whether the next examiner turn may, must or must not bring the T2 unexpected constraint (docs/05). */
export type ConstraintPolicy = "forbidden" | "allowed" | "required";

/** What the domain decided for the next turn; the model only phrases it (docs/05 « Who decides what »). */
export interface TurnInstruction {
  readonly attemptId: AttemptId;
  readonly exam: TargetExam;
  readonly taskCode: TaskCode;
  readonly transcript: readonly TranscriptTurn[];
  readonly detailFollowUpRequired: boolean;
  readonly constraint: ConstraintPolicy;
  readonly closing: boolean;
}

export type FollowUpType =
  | "detail"
  | "new_topic"
  | "clarification"
  | "answer"
  | "constraint"
  | "neutral_prompt"
  | "invite"
  | "challenge"
  | "example"
  | "hypothetical"
  | "closing";

/** Post-turn classifier output (`AI_MODEL_FAST`, off the critical path). */
export interface TurnMetadata {
  readonly followUpType: FollowUpType;
  readonly constraintIntroduced: boolean;
  readonly targetsArgument: boolean;
}

export interface ExaminerModel {
  /** The examiner's next turn as plain French text, streamed in chunks to TTS. */
  nextTurn(instruction: TurnInstruction): AsyncIterable<string>;
  classifyTurn(instruction: TurnInstruction, examinerText: string): Promise<TurnMetadata>;
}
