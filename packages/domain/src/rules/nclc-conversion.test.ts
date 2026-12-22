import type { NclcLevel, SkillScale } from "@tiguidou/exam-specs";
import { describe, expect, it } from "vitest";

import { convertRawScore } from "./nclc-conversion";

const scale = (scoreMax: number, rows: [NclcLevel, number, number][]): SkillScale => ({
  scoreMax,
  nclcTable: rows.map(([nclc, minScore, maxScore]) => ({ nclc, minScore, maxScore })),
});

const TEST_TABLE = scale(20, [
  [10, 16, 20],
  [9, 14, 15],
  [8, 12, 13],
  [7, 10, 11],
]);

describe("convertRawScore", () => {
  it.each([
    [20, 10],
    [16, 10],
    [15, 9],
    [14, 9],
    [13, 8],
    [10, 7],
  ] as const)("gives NCLC for a score in the table (%d → NCLC %d)", (rawScore, nclc) => {
    expect(convertRawScore(TEST_TABLE, rawScore)).toEqual({ ok: true, value: { kind: "level", nclc } });
  });

  it.each([9, 0])("gives « below the lowest level » for a score under the table (%d)", (rawScore) => {
    expect(convertRawScore(TEST_TABLE, rawScore)).toEqual({ ok: true, value: { kind: "below", lowest: 7 } });
  });

  it("finds the lowest level whatever the row order", () => {
    const shuffled = scale(20, [
      [8, 12, 13],
      [10, 14, 20],
    ]);
    expect(convertRawScore(shuffled, 3)).toEqual({ ok: true, value: { kind: "below", lowest: 8 } });
  });

  it.each([
    [13.4, { kind: "level", nclc: 8 }],
    [13.5, { kind: "level", nclc: 9 }],
    [15.9, { kind: "level", nclc: 10 }],
    [9.4, { kind: "below", lowest: 7 }],
    [9.5, { kind: "level", nclc: 7 }],
    [19.5, { kind: "level", nclc: 10 }],
  ] as const)(
    "rounds a decimal score to the nearest integer, half up, before the lookup (%d)",
    (rawScore, value) => {
      expect(convertRawScore(TEST_TABLE, rawScore)).toEqual({ ok: true, value });
    },
  );

  it("is not fooled by floating-point noise around a half", () => {
    // 0.1 * 135 = 13.500000000000002 and 13.5 - 1e-12 both mean 13,5 for a calibrated score.
    expect(convertRawScore(TEST_TABLE, 13.5 - 1e-12)).toEqual({
      ok: true,
      value: { kind: "level", nclc: 9 },
    });
    expect(convertRawScore(TEST_TABLE, 0.1 * 135)).toEqual({ ok: true, value: { kind: "level", nclc: 9 } });
  });

  it.each([20.4, -0.3])("checks the scale on the score before rounding (%d)", (rawScore) => {
    expect(convertRawScore(TEST_TABLE, rawScore)).toMatchObject({
      ok: false,
      error: { kind: "out_of_scale" },
    });
  });

  it.each([21, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "refuses a score outside the scale (%d)",
    (rawScore) => {
      expect(convertRawScore(TEST_TABLE, rawScore)).toEqual({
        ok: false,
        error: { kind: "out_of_scale", rawScore, scoreMax: 20 },
      });
    },
  );

  it("reports a score the table does not cover (the loader refuses such tables)", () => {
    const withGap = scale(20, [
      [10, 16, 20],
      [9, 12, 14],
    ]);
    expect(convertRawScore(withGap, 15)).toEqual({ ok: false, error: { kind: "no_level", score: 15 } });
  });

  it("reports an empty table", () => {
    expect(convertRawScore(scale(20, []), 15)).toEqual({ ok: false, error: { kind: "no_level", score: 15 } });
  });
});
