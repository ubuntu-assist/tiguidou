import { describe, expect, it } from "vitest";

import { checkNclcTable, describeTableDefect } from "./table";
import type { NclcLevel, SkillScale } from "./types";

const scale = (scoreMax: number, rows: [NclcLevel, number, number][]): SkillScale => ({
  scoreMax,
  nclcTable: rows.map(([nclc, minScore, maxScore]) => ({ nclc, minScore, maxScore })),
});

describe("checkNclcTable", () => {
  it("accepts rows that cover every score from the lowest min to the top of the scale", () => {
    expect(
      checkNclcTable(
        scale(20, [
          [10, 16, 20],
          [9, 14, 15],
          [8, 12, 13],
          [7, 10, 11],
        ]),
      ),
    ).toBeNull();
  });

  it("accepts rows in any order, and a lowest min above 0 (below it is « sous NCLC n »)", () => {
    expect(
      checkNclcTable(
        scale(699, [
          [9, 500, 549],
          [10, 550, 699],
        ]),
      ),
    ).toBeNull();
  });

  it("finds the first score without a level", () => {
    expect(
      checkNclcTable(
        scale(20, [
          [10, 16, 20],
          [9, 14, 15],
          [8, 12, 12],
          [7, 10, 11],
        ]),
      ),
    ).toEqual({ kind: "gap", score: 13 });
  });

  it("finds the first score with two levels", () => {
    expect(
      checkNclcTable(
        scale(20, [
          [10, 16, 20],
          [9, 13, 15],
          [8, 12, 13],
        ]),
      ),
    ).toEqual({ kind: "overlap", score: 13 });
  });

  it("requires the highest row to reach the top of the scale", () => {
    expect(
      checkNclcTable(
        scale(20, [
          [10, 16, 19],
          [9, 14, 15],
        ]),
      ),
    ).toEqual({ kind: "gap", score: 20 });
    expect(checkNclcTable(scale(699, [[10, 550, 698]]))).toEqual({ kind: "gap", score: 699 });
  });

  it("refuses a row beyond the top of the scale", () => {
    expect(checkNclcTable(scale(20, [[10, 16, 21]]))).toEqual({
      kind: "beyond_scale",
      nclc: 10,
      maxScore: 21,
      scoreMax: 20,
    });
  });

  it("refuses a level that appears twice", () => {
    expect(
      checkNclcTable(
        scale(20, [
          [9, 16, 20],
          [9, 14, 15],
        ]),
      ),
    ).toEqual({ kind: "duplicate_level", nclc: 9 });
  });
});

describe("describeTableDefect", () => {
  it("explains each defect in French", () => {
    expect(describeTableDefect({ kind: "gap", score: 13 })).toBe("la note 13 n'a pas de niveau");
    expect(describeTableDefect({ kind: "overlap", score: 13 })).toBe("la note 13 a deux niveaux");
    expect(describeTableDefect({ kind: "duplicate_level", nclc: 9 })).toBe(
      "le niveau NCLC 9 apparaît deux fois",
    );
    expect(describeTableDefect({ kind: "beyond_scale", nclc: 10, maxScore: 21, scoreMax: 20 })).toBe(
      "le niveau NCLC 10 va jusqu'à 21, au-delà de la note maximale 20",
    );
  });
});
