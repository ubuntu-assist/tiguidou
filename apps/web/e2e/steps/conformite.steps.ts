import { expect } from "@playwright/test";

import { Then, When } from "../fixtures";

When("j'ouvre la page d'accueil", async ({ page }) => {
  await page.goto("/");
});

Then(/^je vois exactement « (.+) »$/, async ({ page }, text: string) => {
  await expect(page.getByText(text, { exact: true })).toBeVisible();
});
