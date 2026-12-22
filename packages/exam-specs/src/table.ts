import type { NclcLevel, SkillScale } from "./types";

export type TableDefect =
  | { readonly kind: "duplicate_level"; readonly nclc: NclcLevel }
  | {
      readonly kind: "beyond_scale";
      readonly nclc: NclcLevel;
      readonly maxScore: number;
      readonly scoreMax: number;
    }
  | { readonly kind: "gap"; readonly score: number }
  | { readonly kind: "overlap"; readonly score: number };

/**
 * Checks an NCLC table (docs/02 § Table checks): each level appears once, no row goes past the top of the scale,
 * and every integer score from the lowest min to the top of the scale has exactly one level. Bounds are integers
 * with min ≤ max (checked when the document is read). Returns the first defect, or null.
 */
export function checkNclcTable(scale: SkillScale): TableDefect | null {
  const seen = new Set<NclcLevel>();
  for (const row of scale.nclcTable) {
    if (seen.has(row.nclc)) return { kind: "duplicate_level", nclc: row.nclc };
    seen.add(row.nclc);
  }

  for (const row of scale.nclcTable) {
    if (row.maxScore > scale.scoreMax) {
      return { kind: "beyond_scale", nclc: row.nclc, maxScore: row.maxScore, scoreMax: scale.scoreMax };
    }
  }

  const lowest = Math.min(...scale.nclcTable.map((row) => row.minScore));
  for (let score = lowest; score <= scale.scoreMax; score += 1) {
    const levels = scale.nclcTable.filter((row) => row.minScore <= score && score <= row.maxScore).length;
    if (levels === 0) return { kind: "gap", score };
    if (levels > 1) return { kind: "overlap", score };
  }
  return null;
}

export function describeTableDefect(defect: TableDefect): string {
  switch (defect.kind) {
    case "duplicate_level":
      return `le niveau NCLC ${String(defect.nclc)} apparaît deux fois`;
    case "beyond_scale":
      return `le niveau NCLC ${String(defect.nclc)} va jusqu'à ${String(defect.maxScore)}, au-delà de la note maximale ${String(defect.scoreMax)}`;
    case "gap":
      return `la note ${String(defect.score)} n'a pas de niveau`;
    case "overlap":
      return `la note ${String(defect.score)} a deux niveaux`;
  }
}
