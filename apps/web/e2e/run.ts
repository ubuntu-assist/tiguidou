/*
 * `pnpm test:e2e`: generates the @ui scenarios (bddgen), runs them in Chromium at 360 px on Slow 3G, and judges
 * the result against e2e/undefined-baseline.txt with the same rules as the Cucumber runner: a scenario skipped
 * for undefined steps must be listed, a listed scenario must still be undefined, a failure fails.
 *
 *   --update-baseline   rewrite the baseline with the scenarios that are undefined now
 *   any other argument  passed to `playwright test` (e.g. --headed)
 */
import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  formatBaseline,
  judgeAgainstBaseline,
  parseBaseline,
  scenarioKey,
  worstStatus,
  type ScenarioStatus,
} from "@tiguidou/test-support/bdd-baseline";

const argv = process.argv.slice(2);
const updateBaseline = argv.includes("--update-baseline");
const playwrightArgs = argv.filter((arg) => arg !== "--update-baseline" && arg !== "--");
const cwd = fileURLToPath(new URL("..", import.meta.url));
const baselinePath = fileURLToPath(new URL("./undefined-baseline.txt", import.meta.url));
const reportPath = fileURLToPath(new URL("../test-results/e2e.json", import.meta.url));
const BASELINE_HEADER = `# @ui scenarios allowed to have undefined browser steps (not implemented yet), as playwright-bdd skips them.
# One "<feature file>: <scenario name>" per line. This list may only shrink.
# Rewrite it with: pnpm test:e2e -- --update-baseline (then review the diff).
`;

function run(command: string, args: readonly string[]): number {
  return spawnSync(command, args, { cwd, stdio: "inherit" }).status ?? 1;
}

if (run("pnpm", ["exec", "bddgen"]) !== 0) process.exit(1);
run("pnpm", ["exec", "playwright", "test", ...playwrightArgs]);

interface JsonSuite {
  readonly title: string;
  readonly file?: string;
  readonly suites?: readonly JsonSuite[];
  readonly specs?: readonly {
    readonly title: string;
    readonly tests: readonly { readonly status: string }[];
  }[];
}

const STATUS: Readonly<Record<string, ScenarioStatus>> = {
  expected: "passed",
  skipped: "undefined",
  unexpected: "failed",
  flaky: "failed",
};
const EXAMPLE_TITLE = /^Example #\d+$/;

const report = JSON.parse(await readFile(reportPath, "utf8")) as { readonly suites: readonly JsonSuite[] };
const results = new Map<string, ScenarioStatus>();

/** Specs are scenarios, or examples nested in their outline's describe block. */
function collect(suite: JsonSuite, feature: string, parentTitle: string): void {
  for (const spec of suite.specs ?? []) {
    const key = scenarioKey(feature, EXAMPLE_TITLE.test(spec.title) ? parentTitle : spec.title);
    for (const t of spec.tests)
      results.set(key, worstStatus(results.get(key) ?? "passed", STATUS[t.status] ?? "failed"));
  }
  for (const child of suite.suites ?? []) collect(child, feature, child.title);
}
for (const file of report.suites)
  collect(file, (file.file ?? file.title).replace(/\.spec\.[cm]?js$/, ""), file.title);

if (updateBaseline) {
  const undefinedKeys = [...results].filter(([, status]) => status === "undefined").map(([key]) => key);
  await writeFile(baselinePath, formatBaseline(undefinedKeys, BASELINE_HEADER));
  console.log(
    `\nE2E baseline rewritten: ${String(undefinedKeys.length)} undefined scenarios. Review the diff.`,
  );
}

const baseline = parseBaseline(await readFile(baselinePath, "utf8").catch(() => ""));
const { problems, allowedUndefined } = judgeAgainstBaseline(results, baseline);
console.log(
  `\n@ui (playwright-bdd): ${String(results.size)} scenarios, ${String(allowedUndefined)} undefined and listed ` +
    `in the baseline, ${String(problems.length)} problem(s).`,
);
for (const problem of problems) console.error(`  ✗ ${problem}`);
process.exitCode = problems.length > 0 ? 1 : 0;
