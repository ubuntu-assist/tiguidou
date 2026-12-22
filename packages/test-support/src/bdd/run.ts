/*
 * `pnpm test:bdd` / `pnpm test:bdd:check`: runs the default Cucumber profile (cucumber.mjs) and judges the result
 * against the undefined-scenario baseline (./baseline.ts).
 *
 *   --dry-run           match steps without executing them (undefined and ambiguous steps check)
 *   --update-baseline   rewrite the baseline with the scenarios that are undefined now
 *   --verbose           also print Cucumber's summary (with snippets for undefined steps)
 *   --profile <name>    run another profile (wip, ui) as a plain strict Cucumber run, without the baseline
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { loadConfiguration, runCucumber } from "@cucumber/cucumber/api";
import type { Envelope } from "@cucumber/messages";

import {
  formatBaseline,
  judgeAgainstBaseline,
  parseBaseline,
  scenarioKey,
  worstStatus,
  type ScenarioStatus,
} from "./baseline";

const argv = process.argv.slice(2);
const args = new Set(argv);
const dryRun = args.has("--dry-run");
const profileIndex = argv.indexOf("--profile");
const profile = profileIndex === -1 ? undefined : argv[profileIndex + 1];
const repoRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const baselinePath = fileURLToPath(new URL("../../bdd-undefined-baseline.txt", import.meta.url));
const BASELINE_HEADER = `# Scenarios bound in TypeScript that are allowed to be undefined (not implemented yet).
# One "<feature file>: <scenario name>" per line. This list may only shrink: when you implement a scenario,
# remove its line. Rewrite it with: pnpm test:bdd -- --update-baseline (then review the diff).
`;

if (profile !== undefined) {
  const { runConfiguration } = await loadConfiguration(
    { profiles: [profile], provided: { dryRun } },
    { cwd: repoRoot },
  );
  runConfiguration.formats.stdout = "progress";
  const { success } = await runCucumber(runConfiguration, { cwd: repoRoot });
  process.exit(success ? 0 : 1);
}

const { runConfiguration } = await loadConfiguration({ provided: { dryRun } }, { cwd: repoRoot });
runConfiguration.formats.stdout = args.has("--verbose")
  ? "summary"
  : fileURLToPath(new URL("./silent-formatter.ts", import.meta.url));

const pickles = new Map<string, { uri: string; name: string }>();
const pickleOfTestCase = new Map<string, string>();
const testCaseOfStart = new Map<string, string>();
const results = new Map<string, ScenarioStatus>();
const examplesPerKey = new Map<string, number>();
const scenarioNodesPerKey = new Map<string, Set<string>>();

function onMessage(envelope: Envelope): void {
  if (envelope.pickle) {
    const { id, uri, name } = envelope.pickle;
    pickles.set(id, { uri, name });
    const key = scenarioKey(uri, name);
    examplesPerKey.set(key, (examplesPerKey.get(key) ?? 0) + 1);
    // An outline's examples share the scenario node; two different scenario nodes mean a duplicated name.
    const nodes = scenarioNodesPerKey.get(key) ?? new Set<string>();
    nodes.add(envelope.pickle.astNodeIds[0] ?? id);
    scenarioNodesPerKey.set(key, nodes);
  } else if (envelope.testCase) {
    pickleOfTestCase.set(envelope.testCase.id, envelope.testCase.pickleId);
  } else if (envelope.testCaseStarted) {
    testCaseOfStart.set(envelope.testCaseStarted.id, envelope.testCaseStarted.testCaseId);
  } else if (envelope.testStepFinished) {
    const testCaseId = testCaseOfStart.get(envelope.testStepFinished.testCaseStartedId);
    const pickle = pickles.get(pickleOfTestCase.get(testCaseId ?? "") ?? "");
    if (!pickle) return;
    const key = scenarioKey(pickle.uri, pickle.name);
    const status = envelope.testStepFinished.testStepResult.status.toLowerCase() as
      ScenarioStatus | "unknown";
    const normalised: ScenarioStatus = status === "unknown" ? "failed" : status;
    results.set(key, worstStatus(results.get(key) ?? "passed", normalised));
  }
}

await runCucumber(runConfiguration, { cwd: repoRoot }, onMessage);

// Report: scenarios (and examples) per feature file, by status.
const perFeature = new Map<string, Map<ScenarioStatus, number>>();
for (const [key, status] of results) {
  const file = key.slice(0, key.indexOf(":"));
  const counts = perFeature.get(file) ?? new Map<ScenarioStatus, number>();
  counts.set(status, (counts.get(status) ?? 0) + 1);
  perFeature.set(file, counts);
}
console.log(`\nCucumber (TypeScript)${dryRun ? ", dry run" : ""}: scenarios per feature file`);
for (const [file, counts] of [...perFeature].sort(([a], [b]) => a.localeCompare(b))) {
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const examples = [...results.keys()]
    .filter((key) => key.startsWith(`${file}:`))
    .reduce((sum, key) => sum + (examplesPerKey.get(key) ?? 0), 0);
  const detail = [...counts].map(([status, n]) => `${String(n)} ${status}`).join(", ");
  console.log(
    `  ${file.padEnd(34)} ${String(total).padStart(3)} scenarios (${String(examples)} runs): ${detail}`,
  );
}

if (args.has("--update-baseline")) {
  const undefinedKeys = [...results].filter(([, status]) => status === "undefined").map(([key]) => key);
  await writeFile(baselinePath, formatBaseline(undefinedKeys, BASELINE_HEADER));
  console.log(`\nBaseline rewritten: ${String(undefinedKeys.length)} undefined scenarios. Review the diff.`);
}

const baseline = parseBaseline(await readFile(baselinePath, "utf8").catch(() => ""));
const verdict = judgeAgainstBaseline(results, baseline);
const duplicates = [...scenarioNodesPerKey]
  .filter(([, nodes]) => nodes.size > 1)
  .map(([key]) => `Two scenarios share this name in one feature file (names must be unique): ${key}`);
const problems = [...duplicates, ...verdict.problems];
const { allowedUndefined } = verdict;
console.log(
  `\n${String(results.size)} scenarios: ${String(allowedUndefined)} undefined and listed in the baseline, ` +
    `${String(problems.length)} problem(s).`,
);
for (const problem of problems) console.error(`  ✗ ${problem}`);
process.exitCode = problems.length > 0 ? 1 : 0;
