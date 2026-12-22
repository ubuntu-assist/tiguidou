import { describe, expect, it } from "vitest";

import type { EvaluationRepository } from "../ports/repositories";
import { buildEvaluationReport, getEvaluationReport } from "./evaluation-report";
import type { Evaluation } from "../model/evaluation";
import type { AttemptId } from "../model/ids";

const shown = (
  overrides: Partial<Pick<Evaluation, "nclcRange" | "confidence" | "calibrationProvisional">> = {},
) =>
  buildEvaluationReport({
    nclcRange: { min: 8, max: 9 },
    confidence: "medium",
    calibrationProvisional: false,
    ...overrides,
  });

describe("buildEvaluationReport", () => {
  it("shows the range, the estimate label and the confidence", () => {
    expect(shown()).toMatchObject({
      level: { kind: "range", text: "NCLC 8–9" },
      estimateLabel: "Estimation non officielle",
      confidence: "moyenne",
    });
  });

  it.each([
    ["indicative", "indicative"],
    ["low", "faible"],
    ["medium", "moyenne"],
    ["high", "élevée"],
  ] as const)("labels the confidence %s as « %s »", (confidence, label) => {
    expect(shown({ confidence }).confidence).toBe(label);
  });
});

describe("getEvaluationReport", () => {
  const evaluations = (found: Evaluation | null): EvaluationRepository => ({
    findById: () => Promise.resolve(null),
    findByAttempt: () => Promise.resolve(found),
    save: () => Promise.resolve(),
  });

  it("reports that there is no evaluation for the attempt", async () => {
    expect(await getEvaluationReport({ evaluations: evaluations(null) })("attempt-9" as AttemptId)).toEqual({
      ok: false,
      error: { kind: "not_found", attemptId: "attempt-9" },
    });
  });
});
