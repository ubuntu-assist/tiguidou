import type { TargetExam } from "@tiguidou/exam-specs";

import type { NclcLevel } from "./nclc";

export type { TargetExam };

/** CO compréhension orale, CE compréhension écrite, EO expression orale, EE expression écrite. */
export type Skill = "CO" | "CE" | "EO" | "EE";

/** A task of an exam spec, e.g. "TCF_EO_T2", or a diagnostic task such as "DIAG_EO". */
export type TaskCode = string;

export interface TaskSpec {
  readonly code: TaskCode;
  readonly skill: Skill;
  readonly preparationSeconds: number;
  readonly durationSeconds: number;
}

/** One row of an IRCC raw score → NCLC table (versioned data, docs/02). */
export interface NclcTableRow {
  readonly nclc: NclcLevel;
  readonly minScore: number;
  readonly maxScore: number;
}

/** An exam format with its NCLC tables, loaded from packages/exam-specs. */
export interface ExamSpec {
  readonly exam: TargetExam;
  readonly version: string;
  readonly source: string;
  /** ISO date (YYYY-MM-DD) set by a human after checking the official source; null if not verified yet. */
  readonly verifiedOn: string | null;
  readonly tasks: readonly TaskSpec[];
  readonly nclcTables: Readonly<Partial<Record<Skill, readonly NclcTableRow[]>>>;
}
