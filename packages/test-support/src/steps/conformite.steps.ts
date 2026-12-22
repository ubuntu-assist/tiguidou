import { Given, Then, When } from "@cucumber/cucumber";
import { IMMIGRATION_ADVICE_PHRASES } from "@tiguidou/config";
import {
  checkCandidateText,
  type EvaluationReport,
  getEvaluationReport,
  type NclcRange,
} from "@tiguidou/domain";
import assert from "node:assert/strict";

import { anEvaluation } from "../builders";
import { type NclcValue, parseConfiance } from "../parameters";
import type { TiguidouWorld } from "../world";

Given(
  "Aïcha a une évaluation d'expression orale estimée à {plage} avec une confiance {string}",
  async function (this: TiguidouWorld, range: NclcRange, confidence: string) {
    const evaluation = anEvaluation({
      skill: "EO",
      nclcRange: range,
      confidence: parseConfiance(confidence),
      calibrationProvisional: confidence === "indicative",
    });
    await this.evaluations.save(evaluation);
    this.evaluatedAttemptId = evaluation.attemptId;
  },
);

Given(
  "une évaluation est estimée entre {nclc} et {nclc}",
  async function (this: TiguidouWorld, min: NclcValue, max: NclcValue) {
    const evaluation = anEvaluation({ nclcRange: { min: min.level, max: max.level }, confidence: "medium" });
    await this.evaluations.save(evaluation);
    this.evaluatedAttemptId = evaluation.attemptId;
  },
);

async function generateReport(this: TiguidouWorld): Promise<void> {
  assert.ok(this.evaluatedAttemptId, "no evaluation in this scenario");
  this.report = await getEvaluationReport({ evaluations: this.evaluations })(this.evaluatedAttemptId);
}

When("elle consulte son rapport", generateReport);
When("le rapport est généré", generateReport);

Then("elle voit le niveau {string}", function (this: TiguidouWorld, level: string) {
  assert.equal(currentReport(this).level.text, level);
});

Then(/^elle voit la mention « (.+) »$/, function (this: TiguidouWorld, mention: string) {
  assert.ok(reportTexts(currentReport(this)).includes(mention), `« ${mention} » is not in the report`);
});

Then("elle voit la confiance {string}", function (this: TiguidouWorld, confidence: string) {
  assert.equal(currentReport(this).confidence, confidence);
});

Then("le rapport affiche {string}", function (this: TiguidouWorld, level: string) {
  assert.equal(currentReport(this).level.text, level);
});

Then("aucun niveau NCLC chiffré n'est affiché", function (this: TiguidouWorld) {
  const numeric = reportTexts(currentReport(this)).filter((text) => /NCLC \d/.test(text));
  assert.deepEqual(numeric, [], "the report shows a numeric NCLC level");
});

Then(/^le rapport indique « (.+) »$/, function (this: TiguidouWorld, text: string) {
  assert.ok(reportTexts(currentReport(this)).includes(text), `« ${text} » is not in the report`);
});

Then("le rapport propose de refaire la tâche pour affiner l'estimation", function (this: TiguidouWorld) {
  assert.ok(currentReport(this).offers.includes("redo_task"), "the report does not offer to redo the task");
});

When("un texte destiné aux candidats contient {string}", function (this: TiguidouWorld, text: string) {
  this.contentCheck = checkCandidateText(text, { immigrationAdvicePhrases: IMMIGRATION_ADVICE_PHRASES });
});

Then("la vérification de contenu le rejette", function (this: TiguidouWorld) {
  assert.ok(this.contentCheck, "no text was checked");
  assert.equal(this.contentCheck.ok, false, "the content check accepted the text");
});

Then("la vérification de contenu l'accepte", function (this: TiguidouWorld) {
  assert.ok(this.contentCheck, "no text was checked");
  assert.ok(
    this.contentCheck.ok,
    this.contentCheck.ok ? "" : `rejected: ${this.contentCheck.error.found.join(", ")}`,
  );
});

function currentReport(world: TiguidouWorld): EvaluationReport {
  assert.ok(world.report, "no report was generated");
  assert.ok(world.report.ok, "the report could not be generated");
  return world.report.value;
}

/** Every piece of text the report shows. */
function reportTexts(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(reportTexts);
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(reportTexts);
  return [];
}
