import type { NclcLevel } from "@tiguidou/exam-specs";

/** Niveaux de compétence linguistique canadiens (docs/02), 1–12. */
export type { NclcLevel };

/** An estimated interval, e.g. NCLC 8–9. */
export interface NclcRange {
  readonly min: NclcLevel;
  readonly max: NclcLevel;
}
