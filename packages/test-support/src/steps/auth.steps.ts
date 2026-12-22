import { Given, Then, When } from "@cucumber/cucumber";
import { type Country, describePhoneNumberError, normalisePhoneNumber } from "@tiguidou/domain";
import assert from "node:assert/strict";

import type { TiguidouWorld } from "../world";

const COUNTRY_BY_FRENCH_NAME: Readonly<Record<string, Country>> = {
  "au Cameroun": "CM",
  "en Côte d'Ivoire": "CI",
};

Given(
  /^(?:qu')?(\S+) a le numéro "([^"]*)" (au Cameroun|en Côte d'Ivoire)$/,
  function (this: TiguidouWorld, name: string, raw: string, where: string) {
    const country = COUNTRY_BY_FRENCH_NAME[where];
    assert.ok(country, `unknown country « ${where} »`);
    this.people.set(name, { raw, country });
  },
);

function enterNumber(this: TiguidouWorld, name: string, raw?: string): void {
  const person = this.people.get(name);
  assert.ok(person, `${name} has no number in this scenario`);
  this.phoneEntry = normalisePhoneNumber(raw ?? person.raw, person.country);
}

When("{word} saisit son numéro", function (this: TiguidouWorld, name: string) {
  enterNumber.call(this, name);
});

When("{word} saisit le numéro {string}", function (this: TiguidouWorld, name: string, raw: string) {
  enterNumber.call(this, name, raw);
});

Then("le numéro enregistré est {string}", function (this: TiguidouWorld, expected: string) {
  assert.ok(this.phoneEntry, "no number was entered");
  assert.ok(this.phoneEntry.ok, `the number was refused: ${JSON.stringify(this.phoneEntry)}`);
  assert.equal(this.phoneEntry.value.phone, expected);
});

Then(/^le numéro est refusé avec le message « (.+) »$/, function (this: TiguidouWorld, message: string) {
  assert.ok(this.phoneEntry, "no number was entered");
  assert.ok(
    !this.phoneEntry.ok,
    `the number was accepted as ${this.phoneEntry.ok ? this.phoneEntry.value.phone : ""}`,
  );
  assert.equal(describePhoneNumberError(this.phoneEntry.error), message);
});
