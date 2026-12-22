import { Given, Then, When } from "@cucumber/cucumber";
import { type EvaluationReport, getEvaluationReport, type NclcRange } from "@tiguidou/domain";
import assert from "node:assert/strict";

import { anEvaluation } from "../builders";
import { parseConfiance } from "../parameters";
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

When("elle consulte son rapport", async function (this: TiguidouWorld) {
  assert.ok(this.evaluatedAttemptId, "no evaluation in this scenario");
  this.report = await getEvaluationReport({ evaluations: this.evaluations })(this.evaluatedAttemptId);
});

Then("elle voit le niveau {string}", function (this: TiguidouWorld, level: string) {
  assert.equal(currentReport(this).level.text, level);
});

Then(/^elle voit la mention « (.+) »$/, function (this: TiguidouWorld, mention: string) {
  assert.ok(reportTexts(currentReport(this)).includes(mention), `« ${mention} » is not in the report`);
});

Then("elle voit la confiance {string}", function (this: TiguidouWorld, confidence: string) {
  assert.equal(currentReport(this).confidence, confidence);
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
