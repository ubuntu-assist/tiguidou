import type { EvaluationReport } from "@tiguidou/domain";

export interface NclcBadgeProps {
  readonly report: Pick<EvaluationReport, "level" | "estimateLabel" | "confidence">;
}

/**
 * A level as the report gives it: the range (or « Estimation trop incertaine »), always with « Estimation non
 * officielle » and the confidence (docs/09). The domain decides what is shown; this only lays it out.
 */
export function NclcBadge({ report }: NclcBadgeProps) {
  const uncertain = report.level.kind === "too_uncertain";
  return (
    <div className="inline-flex flex-col gap-1 rounded-md bg-paper px-4 py-3">
      <p
        className={
          uncertain
            ? "font-text text-base font-bold text-indigo"
            : "font-display text-3xl font-bold text-indigo"
        }
      >
        {report.level.text}
      </p>
      <p className="font-text text-sm text-label">
        {report.estimateLabel} · Confiance{"\u00A0"}: {report.confidence}
      </p>
    </div>
  );
}
