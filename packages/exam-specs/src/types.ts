/*
 * The shape of an exam spec once loaded. The domain re-exports these types (it may import types from this package
 * only, docs/03); this package never imports the domain.
 */

/** Exams Tiguidou prepares for (docs/02). */
export type TargetExam = "TCF_CANADA" | "TEF_CANADA";
export const TARGET_EXAMS = ["TCF_CANADA", "TEF_CANADA"] as const satisfies readonly TargetExam[];

/** CO compréhension orale, CE compréhension écrite, EO expression orale, EE expression écrite. */
export type Skill = "CO" | "CE" | "EO" | "EE";
export const SKILLS = ["CO", "CE", "EO", "EE"] as const satisfies readonly Skill[];

/** Niveaux de compétence linguistique canadiens (docs/02). */
export type NclcLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** A task of an exam spec, e.g. "TCF_EO_T2", or a diagnostic task such as "DIAG_EO". */
export type TaskCode = string;

export interface TaskSpec {
  readonly code: TaskCode;
  readonly skill: Skill;
  readonly preparationSeconds: number;
  readonly durationSeconds: number;
}

/** One row of an IRCC raw score → NCLC table: every integer score from min to max gives this level. */
export interface NclcTableRow {
  readonly nclc: NclcLevel;
  readonly minScore: number;
  readonly maxScore: number;
}

export interface SkillScale {
  /** Top of the skill's score scale (e.g. 20 for TCF EO/EE, 699 for TCF CO/CE). */
  readonly scoreMax: number;
  readonly nclcTable: readonly NclcTableRow[];
}

/** An exam format with its NCLC tables, from packages/exam-specs (docs/02 § NCLC conversion). */
export interface ExamSpec {
  readonly exam: TargetExam;
  readonly version: string;
  /** ISO date (YYYY-MM-DD) from which IRCC applies this version. */
  readonly effectiveFrom: string;
  readonly source: string;
  /** ISO date (YYYY-MM-DD) set by a human after checking the official source; null if not verified yet. */
  readonly verifiedOn: string | null;
  readonly tasks: readonly TaskSpec[];
  readonly skills: Readonly<Partial<Record<Skill, SkillScale>>>;
}
