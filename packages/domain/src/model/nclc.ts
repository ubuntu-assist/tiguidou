/** Niveaux de compétence linguistique canadiens (docs/02). */
export type NclcLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** An estimated interval, e.g. NCLC 8–9. */
export interface NclcRange {
  readonly min: NclcLevel;
  readonly max: NclcLevel;
}
