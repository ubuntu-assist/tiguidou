import type { Skill, TargetExam, TaskCode } from "./exam";
import type { AttemptId, CandidateId } from "./ids";

export type AttemptMode = "diagnostic" | "practice" | "mock_exam";
export type AttemptStatus = "in_progress" | "ended";

/** One run of a task or a full test by a candidate (docs/02 « Passation »). */
export interface Attempt {
  readonly id: AttemptId;
  readonly candidateId: CandidateId;
  readonly exam: TargetExam;
  readonly skill: Skill;
  readonly taskCode: TaskCode;
  readonly mode: AttemptMode;
  readonly status: AttemptStatus;
  readonly specVersion: string;
  readonly startedAt: Date;
  readonly endedAt: Date | null;
  readonly pausedMs: number;
}
