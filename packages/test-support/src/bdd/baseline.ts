/*
 * Undefined-scenario baseline, shared idea for both BDD runners (docs/04 § CI pipeline).
 *
 * The baseline lists scenarios that are allowed to be undefined because nobody has implemented them yet. It can
 * only shrink: a run fails when
 *   - a step is ambiguous, fails or is pending,
 *   - a scenario is undefined but not listed (a regression, or a new scenario that nobody listed),
 *   - a listed scenario is now fully defined (remove it from the list),
 *   - a listed scenario no longer exists in the run (stale entry).
 */

export type ScenarioStatus = "passed" | "skipped" | "undefined" | "pending" | "ambiguous" | "failed";

const SEVERITY: Record<ScenarioStatus, number> = {
  passed: 0,
  skipped: 1,
  undefined: 2,
  pending: 3,
  ambiguous: 4,
  failed: 5,
};

/** A scenario outline yields one result per example; the scenario takes the worst status. */
export function worstStatus(a: ScenarioStatus, b: ScenarioStatus): ScenarioStatus {
  return SEVERITY[b] > SEVERITY[a] ? b : a;
}

/** "paiement-pass.feature: Achat réussi avec MTN Mobile Money" (stable across line moves). */
export function scenarioKey(featureUri: string, scenarioName: string): string {
  const file = featureUri.split("/").pop() ?? featureUri;
  return `${file}: ${scenarioName}`;
}

export function parseBaseline(text: string): Set<string> {
  return new Set(
    text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "" && !line.startsWith("#")),
  );
}

export function formatBaseline(keys: Iterable<string>, header: string): string {
  const lines = [...keys].sort((a, b) => a.localeCompare(b, "fr"));
  return `${header.trimEnd()}\n${lines.join("\n")}\n`;
}

export interface BaselineVerdict {
  readonly problems: readonly string[];
  readonly allowedUndefined: number;
}

export function judgeAgainstBaseline(
  results: ReadonlyMap<string, ScenarioStatus>,
  baseline: ReadonlySet<string>,
): BaselineVerdict {
  const problems: string[] = [];
  let allowedUndefined = 0;

  for (const [key, status] of results) {
    const listed = baseline.has(key);
    if (status === "ambiguous") problems.push(`Ambiguous step: ${key}`);
    else if (status === "failed") problems.push(`Failed: ${key}`);
    else if (status === "pending")
      problems.push(`Pending step (tag the scenario @wip while you work): ${key}`);
    else if (status === "undefined") {
      if (listed) allowedUndefined += 1;
      else problems.push(`Undefined and not in the baseline: ${key}`);
    } else if (listed) {
      problems.push(`Now defined, remove it from the baseline: ${key}`);
    }
  }
  for (const key of baseline) {
    if (!results.has(key)) problems.push(`Stale baseline entry (no such scenario in this run): ${key}`);
  }
  return { problems, allowedUndefined };
}
