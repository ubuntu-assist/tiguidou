import type { Country } from "@tiguidou/domain";
import { createBdd, test as base } from "playwright-bdd";

/**
 * Chrome DevTools' "Slow 3G" preset (2 s latency, ≈ 400 kbit/s each way): every @ui scenario runs on it, so the
 * Definition of Done's "works on Slow 3G" (CLAUDE.md §8) is checked by the suite itself.
 */
export const SLOW_3G = {
  offline: false,
  latency: 2000,
  downloadThroughput: 50_000,
  uploadThroughput: 50_000,
};

/** What a scenario remembers between its steps (the browser twin of the Cucumber World). */
export interface Scenario {
  readonly people: Map<string, { readonly raw: string; readonly country: Country }>;
  current: string | undefined;
}

export const test = base.extend<{ scenario: Scenario }>({
  page: async ({ page, browserName }, use) => {
    if (browserName === "chromium") {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Network.emulateNetworkConditions", SLOW_3G);
    }
    await use(page);
  },
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures take their dependencies by destructuring.
  scenario: async ({}, use) => {
    await use({ people: new Map(), current: undefined });
  },
});

export const { Given, When, Then } = createBdd(test);
