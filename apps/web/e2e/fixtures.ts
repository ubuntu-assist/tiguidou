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

export const test = base.extend({
  page: async ({ page, browserName }, use) => {
    if (browserName === "chromium") {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Network.emulateNetworkConditions", SLOW_3G);
    }
    await use(page);
  },
});

export const { Given, When, Then } = createBdd(test);
