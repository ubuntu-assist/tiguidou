/** Assessment criteria of the productive skills (docs/02), named as in the grader output (docs/06). */
export type Criterion =
  | "task_achievement"
  | "coherence"
  | "lexicon"
  | "grammar"
  | "register_and_format"
  | "interaction"
  | "fluency_intelligibility"
  | "spontaneity";

export type Band = 0 | 1 | 2 | 3 | 4 | 5;

export interface CriterionRating {
  readonly band: Band;
  /** Quotes from the candidate's speech or text. A rating without evidence is rejected (docs/05). */
  readonly evidence: readonly string[];
  readonly why: string;
  readonly insufficientEvidence: boolean;
}

/**
 * One grader sample: a rating per criterion, never an NCLC (CLAUDE.md §6). A criterion that does not apply to the
 * task (interaction outside TCF EO tâche 2) is null; a criterion the task does not have is absent.
 */
export interface CriteriaRatings {
  readonly promptId: string;
  readonly promptVersion: number;
  readonly modelId: string;
  readonly criteria: Readonly<Partial<Record<Criterion, CriterionRating | null>>>;
}
