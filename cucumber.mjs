// Cucumber (TypeScript steps) configuration: docs/04, ADR-0002. The French keywords come from each feature's
// `# language: fr` header. @py scenarios are bound in Python (pytest-bdd), @ui ones also in the browser
// (playwright-bdd, apps/web/playwright.config.ts).
const common = {
  paths: ["features/**/*.feature"],
  import: ["packages/test-support/src/support/**/*.ts", "packages/test-support/src/steps/**/*.ts"],
  format: ["progress"],
};

/** CI and `pnpm test:bdd`: everything bound in TypeScript that is not in progress, browser-only or slow. */
export default {
  ...common,
  tags: "not @wip and not @ui and not @contract and not @slow and not @py and not @mobile",
};

/** The scenario being implemented (docs/04 § The loop). */
export const wip = { ...common, tags: "@wip and not @py" };

/** @ui scenarios at the domain level; their browser binding runs through playwright-bdd. */
export const ui = { ...common, tags: "@ui and not @wip and not @py" };
