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
 * Converts a raw score on the skill's scale to NCLC with the spec's table (docs/02 § Conversion): the score must lie
 * on the scale, is rounded to the nearest integer, then looked up. Deterministic
 * domain code: the LLM never outputs the NCLC (CLAUDE.md §6).
 */
export function convertRawScore(
  scale: SkillScale,
  rawScore: number,
): Result<NclcConversion, NclcConversionError> {
  if (!(rawScore >= 0 && rawScore <= scale.scoreMax)) {
    return err({ kind: "out_of_scale", rawScore, scoreMax: scale.scoreMax });
  }
  const score = roundHalfUp(rawScore);
  const row = scale.nclcTable.find((candidate) => candidate.minScore <= score && score <= candidate.maxScore);
  if (row !== undefined) return ok({ kind: "level", nclc: row.nclc });

  const lowest = scale.nclcTable.reduce<SkillScale["nclcTable"][number] | undefined>(
    (low, candidate) => (low === undefined || candidate.minScore < low.minScore ? candidate : low),
    undefined,
  );
  if (lowest !== undefined && score < lowest.minScore) return ok({ kind: "below", lowest: lowest.nclc });
  return err({ kind: "no_level", score });
}

/**
 * Official scores are integers: the calibrated estimate is rounded to the nearest one, half up (13,5 → 14), so the
 * estimate is not biased either way. Rounding to 6 decimals first absorbs floating-point noise (13.4999999999 is
 * 13,5).
 */
function roundHalfUp(rawScore: number): number {
  return Math.round(Math.round(rawScore * 1e6) / 1e6);
}
