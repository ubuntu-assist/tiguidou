import type { NclcLevel, SkillScale } from "@tiguidou/exam-specs";

import { err, ok, type Result } from "../result";

/** A level from the table, or « sous NCLC n » for a score under the table's lowest row. */
export type NclcConversion =
  | { readonly kind: "level"; readonly nclc: NclcLevel }
  | { readonly kind: "below"; readonly lowest: NclcLevel };

export type NclcConversionError =
  | { readonly kind: "out_of_scale"; readonly rawScore: number; readonly scoreMax: number }
  /** The table has no level for this score: impossible with a table the loader accepted. */
  | { readonly kind: "no_level"; readonly score: number };

/**
 * Converts a raw score on the skill's scale to NCLC with the spec's table (docs/02 § Conversion). Deterministic
 * domain code: the LLM never outputs the NCLC (CLAUDE.md §6).
 */
export function convertRawScore(
  scale: SkillScale,
  rawScore: number,
): Result<NclcConversion, NclcConversionError> {
  if (!(rawScore >= 0 && rawScore <= scale.scoreMax)) {
    return err({ kind: "out_of_scale", rawScore, scoreMax: scale.scoreMax });
  }
  const row = scale.nclcTable.find(
    (candidate) => candidate.minScore <= rawScore && rawScore <= candidate.maxScore,
  );
  if (row !== undefined) return ok({ kind: "level", nclc: row.nclc });

  const lowest = scale.nclcTable.reduce<SkillScale["nclcTable"][number] | undefined>(
    (low, candidate) => (low === undefined || candidate.minScore < low.minScore ? candidate : low),
    undefined,
  );
  if (lowest !== undefined && rawScore < lowest.minScore) return ok({ kind: "below", lowest: lowest.nclc });
  return err({ kind: "no_level", score: rawScore });
}
