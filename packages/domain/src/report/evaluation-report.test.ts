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

  it("does not show a range wider than one level in numbers, and offers to redo the task", () => {
    const report = shown({ nclcRange: { min: 6, max: 9 } });

    expect(report.level).toEqual({ kind: "too_uncertain", text: "Estimation trop incertaine" });
    expect(report.offers).toEqual(["redo_task"]);
    expect(JSON.stringify(report)).not.toMatch(/NCLC \d/);
  });

  it("shows a single-level range as one level, never « NCLC 8–8 »", () => {
    expect(shown({ nclcRange: { min: 8, max: 8 } }).level).toEqual({ kind: "range", text: "NCLC 8" });
  });

  it("shows a one-level-wide range and offers nothing", () => {
    expect(shown({ nclcRange: { min: 8, max: 9 } })).toMatchObject({ level: { kind: "range" }, offers: [] });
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
