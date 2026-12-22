import type { Confidence, Evaluation } from "../model/evaluation";
import type { AttemptId } from "../model/ids";
import type { EvaluationRepository } from "../ports/repositories";
import { err, ok, type Result } from "../result";

/** Required copy next to any score (docs/12, CLAUDE.md §6). */
export const ESTIMATE_LABEL = "Estimation non officielle";

const CONFIDENCE_LABELS: Readonly<Record<Confidence, string>> = {
  indicative: "indicative",
  low: "faible",
  medium: "moyenne",
  high: "élevée",
};

/** What the candidate's report shows about an evaluation (docs/05 § Feedback report, docs/02 invariants). */
export interface EvaluationReport {
  readonly level: { readonly kind: "range"; readonly text: string };
  readonly estimateLabel: typeof ESTIMATE_LABEL;
  readonly confidence: string;
}

export function buildEvaluationReport(
  evaluation: Pick<Evaluation, "nclcRange" | "confidence" | "calibrationProvisional">,
): EvaluationReport {
  const { min, max } = evaluation.nclcRange;
  return {
    level: { kind: "range", text: `NCLC ${String(min)}–${String(max)}` },
    estimateLabel: ESTIMATE_LABEL,
    confidence: CONFIDENCE_LABELS[evaluation.confidence],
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
