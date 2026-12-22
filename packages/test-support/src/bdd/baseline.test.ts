import { describe, expect, it } from "vitest";

import {
  formatBaseline,
  judgeAgainstBaseline,
  parseBaseline,
  scenarioKey,
  worstStatus,
  type ScenarioStatus,
} from "./baseline";

const results = (entries: [string, ScenarioStatus][]) => new Map(entries);

describe("judgeAgainstBaseline", () => {
  it("accepts undefined scenarios that are listed", () => {
    const verdict = judgeAgainstBaseline(results([["a", "undefined"]]), new Set(["a"]));
    expect(verdict).toEqual({ problems: [], allowedUndefined: 1 });
  });

  it("rejects an undefined scenario that is not listed", () => {
    const verdict = judgeAgainstBaseline(results([["a", "undefined"]]), new Set());
    expect(verdict.problems).toEqual(["Undefined and not in the baseline: a"]);
  });

  it.each(["passed", "skipped"] as const)("asks to remove a listed scenario that is now %s", (status) => {
    const verdict = judgeAgainstBaseline(results([["a", status]]), new Set(["a"]));
    expect(verdict.problems).toEqual(["Now defined, remove it from the baseline: a"]);
  });

  it.each([
    ["ambiguous", "Ambiguous step: a"],
    ["failed", "Failed: a"],
    ["pending", "Pending step (tag the scenario @wip while you work): a"],
  ] as const)("always rejects a %s scenario, listed or not", (status, message) => {
    expect(judgeAgainstBaseline(results([["a", status]]), new Set(["a"])).problems).toEqual([message]);
    expect(judgeAgainstBaseline(results([["a", status]]), new Set()).problems).toEqual([message]);
  });

  it("rejects a stale entry", () => {
    const verdict = judgeAgainstBaseline(results([]), new Set(["gone"]));
    expect(verdict.problems).toEqual(["Stale baseline entry (no such scenario in this run): gone"]);
  });

  it("accepts passing scenarios that are not listed", () => {
    expect(judgeAgainstBaseline(results([["a", "passed"]]), new Set()).problems).toEqual([]);
  });
});

describe("helpers", () => {
  it("keys a scenario by file name and scenario name", () => {
    expect(scenarioKey("features/recus.feature", "Liste des reçus")).toBe("recus.feature: Liste des reçus");
  });

  it("keeps the worst status of an outline's examples", () => {
    expect(worstStatus("passed", "undefined")).toBe("undefined");
    expect(worstStatus("failed", "undefined")).toBe("failed");
  });

  it("round-trips the baseline file, ignoring comments and blank lines", () => {
    const text = formatBaseline(["b", "a"], "# header");
    expect(text).toBe("# header\na\nb\n");
    expect(parseBaseline(`${text}\n  \n# note\n`)).toEqual(new Set(["a", "b"]));
  });
});
