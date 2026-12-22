import type { Confidence, Evaluation } from "../model/evaluation";
import type { AttemptId } from "../model/ids";
import type { EvaluationRepository } from "../ports/repositories";
import { err, ok, type Result } from "../result";

/** Required copy next to any score (docs/12, CLAUDE.md §6). */
export const ESTIMATE_LABEL = "Estimation non officielle";
/** Shown instead of numbers when the range is too wide (docs/12). */
export const TOO_UNCERTAIN = "Estimation trop incertaine";

const CONFIDENCE_LABELS: Readonly<Record<Confidence, string>> = {
  indicative: "indicative",
  low: "faible",
  medium: "moyenne",
  high: "élevée",
};

/** What the candidate's report shows about an evaluation (docs/05 § Feedback report, docs/02 invariants). */
export interface EvaluationReport {
  readonly level:
    | { readonly kind: "range"; readonly text: string }
    | { readonly kind: "too_uncertain"; readonly text: typeof TOO_UNCERTAIN };
  readonly estimateLabel: typeof ESTIMATE_LABEL;
  readonly confidence: string;
  /** Actions the report offers the candidate. */
  readonly offers: readonly "redo_task"[];
}

export function buildEvaluationReport(
  evaluation: Pick<Evaluation, "nclcRange" | "confidence" | "calibrationProvisional">,
): EvaluationReport {
  const { min, max } = evaluation.nclcRange;
  // A numeric range is shown only if max − min ≤ 1 (docs/02 § Domain invariants).
  const tooUncertain = max - min > 1;
  return {
    level: tooUncertain
      ? { kind: "too_uncertain", text: TOO_UNCERTAIN }
      : { kind: "range", text: min === max ? `NCLC ${String(min)}` : `NCLC ${String(min)}–${String(max)}` },
    estimateLabel: ESTIMATE_LABEL,
    confidence: CONFIDENCE_LABELS[evaluation.confidence],
    offers: tooUncertain ? ["redo_task"] : [],
  };
}

export type EvaluationReportError = { readonly kind: "not_found"; readonly attemptId: AttemptId };

export const getEvaluationReport =
  (deps: { readonly evaluations: EvaluationRepository }) =>
  async (attemptId: AttemptId): Promise<Result<EvaluationReport, EvaluationReportError>> => {
    const evaluation = await deps.evaluations.findByAttempt(attemptId);
    return evaluation === null
      ? err({ kind: "not_found", attemptId })
      : ok(buildEvaluationReport(evaluation));
  };
