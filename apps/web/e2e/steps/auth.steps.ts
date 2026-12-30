import { expect } from "@playwright/test";
import { DEFAULT_OTP_POLICY } from "@tiguidou/config";
import { normalisePhoneNumber } from "@tiguidou/domain";

import { TEST_TOKEN_HEADER } from "../../src/server/test-endpoint";
import { Given, type Scenario, Then, When } from "../fixtures";

const COUNTRIES = { "au Cameroun": "CM", "en Côte d'Ivoire": "CI" } as const;
const CHANNEL_LABELS: Readonly<Record<string, string>> = { SMS: "Par SMS", WhatsApp: "Par WhatsApp" };

function current(scenario: Scenario, name = scenario.current) {
  const person = name === undefined ? undefined : scenario.people.get(name);
  if (person === undefined) throw new Error(`${name ?? "nobody"} has no number in this scenario`);
  scenario.current = name;
  return person;
}

Given(
  /^(\S+) a le numéro "([^"]*)" (au Cameroun|en Côte d'Ivoire)$/,
  ({ scenario }, name: string, raw: string, where: keyof typeof COUNTRIES) => {
    scenario.people.set(name, { raw, country: COUNTRIES[where] });
  },
);

// The e2e server runs with the default thresholds (docs/03); these steps check the scenario states the same ones.
// playwright-bdd needs a destructuring pattern as the first argument, even when no fixture is used.
/* eslint-disable no-empty-pattern */
Given("un code de connexion expire après {int} minutes", ({}, minutes: number) => {
  expect(minutes).toBe(DEFAULT_OTP_POLICY.expiryMinutes);
});

Given(
  "après {int} codes erronés le numéro est bloqué pendant {int} minutes",
  ({}, attempts: number, minutes: number) => {
    expect(attempts).toBe(DEFAULT_OTP_POLICY.maxAttempts);
    expect(minutes).toBe(DEFAULT_OTP_POLICY.lockoutMinutes);
  },
);

When(
  "{word} demande un code de connexion par {string}",
  async ({ page, scenario }, name: string, via: string) => {
    const person = current(scenario, name);
    const channel = CHANNEL_LABELS[via];
    if (channel === undefined) throw new Error(`unknown channel « ${via} »`);
    await page.goto("/connexion");
    await page.getByLabel("Pays").selectOption(person.country);
    await page.getByLabel("Ton numéro de téléphone").fill(person.raw);
    await page.getByLabel(channel).check();
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    await expect(page.getByLabel("Code reçu (6 chiffres)")).toBeVisible();
  },
);

When(/^(?:elle|il) saisit le code reçu$/, async ({ page, request, scenario }) => {
  const person = current(scenario);
  const normalised = normalisePhoneNumber(person.raw, person.country);
  if (!normalised.ok) throw new Error(`invalid number ${person.raw}`);
  const response = await request.get(`/api/test/otp?phone=${encodeURIComponent(normalised.value.phone)}`, {
    headers: { [TEST_TOKEN_HEADER]: process.env["E2E_TEST_TOKEN"] ?? "" },
  });
  expect(response.status(), "the test endpoint did not give the code").toBe(200);
  const { code } = (await response.json()) as { code: string };
  await page.getByLabel("Code reçu (6 chiffres)").fill(code);
  await page.getByRole("button", { name: "Me connecter" }).click();
});

Then("elle est connectée", async ({ page }) => {
  await expect(page).toHaveURL(/\/espace$/);
  await expect(page.getByRole("heading", { name: "Ton espace" })).toBeVisible();
  const session = (await page.context().cookies()).find((cookie) => cookie.name === "tg_session");
  expect(session?.httpOnly, "the session cookie is not httpOnly").toBe(true);
  expect(session?.secure).toBe(true);
  expect(session?.sameSite).toBe("Lax");
});
