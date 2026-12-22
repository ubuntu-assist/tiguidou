import { describe, expect, it } from "vitest";

import { describeLoadError, loadExamSpecs, type LoaderEnvironment } from "./loader";

/** A spec document as parsed from YAML (snake_case keys), valid unless a test overrides a field. */
const document = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  exam: "TCF_CANADA",
  version: "2026-01",
  effective_from: "2026-01-15",
  source: "test source",
  verified_on: "2026-02-01",
  skills: {
    EO: {
      score_max: 20,
      nclc: [
        { nclc: 10, min: 16, max: 20 },
        { nclc: 9, min: 14, max: 15 },
      ],
    },
  },
  ...overrides,
});

const load = (documents: readonly unknown[], appEnv: LoaderEnvironment = "test", warnings: string[] = []) =>
  loadExamSpecs(documents, { appEnv, warn: (message) => warnings.push(message) });

describe("loadExamSpecs", () => {
  it("turns parsed documents into exam specs", () => {
    const result = load([document()]);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.all()).toEqual([
      {
        exam: "TCF_CANADA",
        version: "2026-01",
        effectiveFrom: "2026-01-15",
        source: "test source",
        verifiedOn: "2026-02-01",
        tasks: [],
        skills: {
          EO: {
            scoreMax: 20,
            nclcTable: [
              { nclc: 10, minScore: 16, maxScore: 20 },
              { nclc: 9, minScore: 14, maxScore: 15 },
            ],
          },
        },
      },
    ]);
  });

  it("reads tasks", () => {
    const result = load([
      document({
        tasks: [{ code: "TCF_EO_T2", skill: "EO", preparation_seconds: 120, duration_seconds: 210 }],
      }),
    ]);
    expect(result.ok && result.value.all()[0]?.tasks).toEqual([
      { code: "TCF_EO_T2", skill: "EO", preparationSeconds: 120, durationSeconds: 210 },
    ]);
  });

  it.each(["staging", "production"] as const)(
    "refuses unverified specs in %s, naming every one",
    (appEnv) => {
      const result = load(
        [
          document({ verified_on: null }),
          document({ version: "2027-02", effective_from: "2027-03-10", verified_on: "2027-02-10" }),
          document({ exam: "TEF_CANADA", verified_on: null }),
        ],
        appEnv,
      );

      expect(result).toEqual({
        ok: false,
        error: {
          kind: "unverified",
          specs: [
            { exam: "TCF_CANADA", version: "2026-01" },
            { exam: "TEF_CANADA", version: "2026-01" },
          ],
        },
      });
      if (!result.ok) {
        expect(describeLoadError(result.error)).toBe(
          "spécification non vérifiée : TCF_CANADA 2026-01\nspécification non vérifiée : TEF_CANADA 2026-01",
        );
      }
    },
  );

  it.each(["local", "test"] as const)("loads unverified specs in %s with one warning each", (appEnv) => {
    const warnings: string[] = [];
    const result = load(
      [
        document({ verified_on: null }),
        document({ version: "2027-02", effective_from: "2027-03-10" }),
        document({ version: "2028-01", effective_from: "2028-01-15", verified_on: null }),
      ],
      appEnv,
      warnings,
    );

    expect(result.ok && result.value.all()).toHaveLength(3);
    expect(warnings).toEqual([
      `spécification non vérifiée : TCF_CANADA 2026-01 (acceptée en environnement ${appEnv})`,
      `spécification non vérifiée : TCF_CANADA 2028-01 (acceptée en environnement ${appEnv})`,
    ]);
  });

  it("does not warn about verified specs", () => {
    const warnings: string[] = [];
    load([document()], "local", warnings);
    expect(warnings).toEqual([]);
  });

  it.each(["local", "test", "staging", "production"] as const)(
    "refuses an incoherent table in %s",
    (appEnv) => {
      const gap = {
        EO: {
          score_max: 20,
          nclc: [
            { nclc: 10, min: 16, max: 20 },
            { nclc: 9, min: 14, max: 14 },
          ],
        },
      };
      const result = load([document({ skills: gap, verified_on: null })], appEnv);

      expect(result).toEqual({
        ok: false,
        error: {
          kind: "invalid_table",
          spec: { exam: "TCF_CANADA", version: "2026-01" },
          skill: "EO",
          defect: { kind: "gap", score: 15 },
        },
      });
      if (!result.ok) {
        expect(describeLoadError(result.error)).toBe(
          "table NCLC invalide : TCF_CANADA 2026-01 EO, la note 15 n'a pas de niveau",
        );
      }
    },
  );

  it("refuses a table whose top row stops below the declared score_max", () => {
    const short = { EO: { score_max: 20, nclc: [{ nclc: 10, min: 16, max: 19 }] } };
    const result = load([document({ skills: short })]);
    expect(result.ok || describeLoadError(result.error)).toBe(
      "table NCLC invalide : TCF_CANADA 2026-01 EO, la note 20 n'a pas de niveau",
    );
  });

  it("names every version in effect from the same date", () => {
    const result = load([
      document({ version: "a", effective_from: "2027-03-10" }),
      document({ version: "b", effective_from: "2027-03-10" }),
      document({ version: "c", effective_from: "2027-03-10" }),
    ]);
    expect(result.ok || describeLoadError(result.error)).toBe(
      "deux versions en vigueur le même jour : TCF_CANADA a, b et c depuis le 2027-03-10",
    );
  });

  it("refuses two versions of an exam in effect from the same date, naming both", () => {
    const result = load([
      document({ version: "2027-02", effective_from: "2027-03-10" }),
      document({ exam: "TEF_CANADA", version: "2027-02", effective_from: "2027-03-10" }),
      document({ version: "2027-02b", effective_from: "2027-03-10" }),
    ]);

    expect(result).toEqual({
      ok: false,
      error: {
        kind: "same_effective_date",
        exam: "TCF_CANADA",
        versions: ["2027-02", "2027-02b"],
        effectiveFrom: "2027-03-10",
      },
    });
    if (!result.ok) {
      expect(describeLoadError(result.error)).toBe(
        "deux versions en vigueur le même jour : TCF_CANADA 2027-02 et 2027-02b depuis le 2027-03-10",
      );
    }
  });

  it.each([
    ["an unknown exam", { exam: "DELF" }],
    ["a missing source", { source: undefined }],
    ["a malformed date", { effective_from: "15/01/2026" }],
    ["a level outside 1–12", { skills: { EO: { score_max: 20, nclc: [{ nclc: 13, min: 0, max: 20 }] } } }],
    ["a decimal bound", { skills: { EO: { score_max: 20, nclc: [{ nclc: 9, min: 0.5, max: 20 }] } } }],
    ["min above max", { skills: { EO: { score_max: 20, nclc: [{ nclc: 9, min: 15, max: 14 }] } } }],
    ["an unknown skill", { skills: { XX: { score_max: 20, nclc: [{ nclc: 9, min: 0, max: 20 }] } } }],
    ["an unknown field", { verifed_on: null }],
    ["a skill without score_max", { skills: { EO: { nclc: [{ nclc: 10, min: 16, max: 20 }] } } }],
  ])("refuses a document with %s", (_case, overrides) => {
    const result = load([document(overrides)]);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("invalid_document");
      expect(describeLoadError(result.error)).toMatch(/^spécification illisible n° 1 : /);
    }
  });
});
