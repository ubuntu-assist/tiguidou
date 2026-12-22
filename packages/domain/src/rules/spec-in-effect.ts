import type { ExamSpec, TargetExam } from "@tiguidou/exam-specs";

import { err, ok, type Result } from "../result";

export type SpecChoiceError = {
  readonly kind: "none_in_effect";
  readonly exam: TargetExam;
  readonly date: string;
};

/**
 * The spec an attempt uses (docs/02 § Version in effect): among the specs of its exam, the one with the latest
 * effective_from on or before the attempt's start date, calendar dates compared in UTC. Two versions in effect from
 * the same date: the later version name wins. Which specs count (verified or not) is decided when they are loaded.
 */
export function specInEffect(
  specs: readonly ExamSpec[],
  exam: TargetExam,
  startedAt: Date,
): Result<ExamSpec, SpecChoiceError> {
  const date = startedAt.toISOString().slice(0, 10);
  let chosen: ExamSpec | undefined;
  for (const spec of specs) {
    if (spec.exam !== exam || spec.effectiveFrom > date) continue;
    if (chosen === undefined || isLater(spec, chosen)) chosen = spec;
  }
  return chosen === undefined ? err({ kind: "none_in_effect", exam, date }) : ok(chosen);
}

export function describeSpecChoiceError(error: SpecChoiceError): string {
  return `aucune spécification en vigueur : ${error.exam} au ${error.date}`;
}

function isLater(spec: ExamSpec, than: ExamSpec): boolean {
  if (spec.effectiveFrom !== than.effectiveFrom) return spec.effectiveFrom > than.effectiveFrom;
  return spec.version > than.version;
}
