// Browser binding of @ui scenarios (docs/04, ADR-0002), generated from the same /features by playwright-bdd.
// Run it with `pnpm test:e2e` (e2e/run.ts), which judges skipped scenarios against e2e/undefined-baseline.txt.
import { randomUUID } from "node:crypto";

import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const testDir = defineBddConfig({
  features: "../../features/**/*.feature",
  featuresRoot: "../../features",
  steps: ["e2e/fixtures.ts", "e2e/steps/**/*.ts"],
  tags: "@ui and not @wip and not @py",
  // A scenario with undefined steps is generated as skipped; e2e/run.ts fails unless it is in the baseline.
  missingSteps: "skip-scenario",
});

const port = 3100;
// Token of the test-only endpoint, fresh for each run; workers inherit it through the environment.
process.env["E2E_TEST_TOKEN"] ??= randomUUID();
const externalBaseUrl = process.env["E2E_BASE_URL"];

export default defineConfig({
  testDir,
  forbidOnly: Boolean(process.env["CI"]),
  reporter: [[process.env["CI"] ? "github" : "list"], ["json", { outputFile: "test-results/e2e.json" }]],
  use: {
    baseURL: externalBaseUrl ?? `http://localhost:${String(port)}`,
    // Definition of Done: works at 360 px wide (CLAUDE.md §8); Slow 3G is applied in e2e/fixtures.ts.
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
    locale: "fr-CM",
    timezoneId: "Africa/Douala",
    trace: "retain-on-failure",
  },
  projects: [{ name: "android-360", use: { browserName: "chromium" } }],
  // The production build, as Lighthouse sees it.
  ...(externalBaseUrl === undefined && {
    webServer: {
      command: `pnpm run build && pnpm run start --port ${String(port)}`,
      url: `http://localhost:${String(port)}`,
      reuseExistingServer: !process.env["CI"],
      timeout: 240_000,
      env: { NEXT_TELEMETRY_DISABLED: "1", APP_ENV: "test", E2E_TEST_TOKEN: process.env["E2E_TEST_TOKEN"] },
    },
  }),
});
