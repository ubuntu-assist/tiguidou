// Browser binding of @ui scenarios (docs/04, ADR-0002), generated from the same /features by playwright-bdd.
// Configuration only for now: the first @ui scenario adds the web server, the steps and `pnpm test:e2e`.
import { defineConfig } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const testDir = defineBddConfig({
  features: "../../features/**/*.feature",
  featuresRoot: "../../features",
  steps: "e2e/steps/**/*.ts",
  tags: "@ui and not @wip and not @py",
  missingSteps: "fail-on-gen",
});

export default defineConfig({
  testDir,
  forbidOnly: Boolean(process.env["CI"]),
  reporter: process.env["CI"] ? "github" : "list",
  use: {
    baseURL: process.env["E2E_BASE_URL"] ?? "http://localhost:3000",
    // Definition of Done: works at 360 px wide (docs/03, CLAUDE.md §8). "Slow 3G" throttling comes with the
    // first @ui scenario (Chromium DevTools protocol).
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
    locale: "fr-CM",
    timezoneId: "Africa/Douala",
    trace: "retain-on-failure",
  },
  projects: [{ name: "android-360", use: { browserName: "chromium" } }],
});
