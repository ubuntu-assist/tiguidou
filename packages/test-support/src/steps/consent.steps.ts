import { Given, Then, When } from "@cucumber/cucumber";
import { startOralAttempt } from "@tiguidou/domain";
import assert from "node:assert/strict";

import { aCandidate } from "../builders";
import { parseDuree } from "../parameters";
import type { TiguidouWorld } from "../world";

/** Aïcha is the builder's default candidate. */
const aicha = aCandidate();

Given(
  "Aïcha n'a jamais donné son consentement à l'enregistrement de sa voix",
  async function (this: TiguidouWorld) {
    assert.equal(await this.consents.findActive(aicha.id, "voice_recording"), null);
  },
);

async function startOralTask(this: TiguidouWorld): Promise<void> {
  this.oralStart = await startOralAttempt({
    consents: this.consents,
    voiceRooms: this.voiceRooms,
    ids: this.ids,
  })({
    candidateId: aicha.id,
  });
}

When("elle démarre sa première tâche orale", startOralTask);

Then(
  "le texte de consentement lui est présenté avec la durée de conservation de {string}",
  function (this: TiguidouWorld, retention: string) {
    assert.equal(this.oralStart?.kind, "consent_required", "the consent text was not presented");
    const [value = "", unit = ""] = retention.split(" ");
    const expected = parseDuree(value, unit);
    assert.equal(expected.unit, "days");
    assert.deepEqual(this.oralStart.consent.retention, { days: expected.value });
    assert.ok(this.oralStart.consent.text.includes(retention), `the text does not state « ${retention} »`);
  },
);

Then("aucun enregistrement ne commence avant son accord", function (this: TiguidouWorld) {
  assert.deepEqual(this.voiceRooms.created, [], "a recording room was created");
});
