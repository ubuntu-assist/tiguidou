import { Given, Then, When } from "@cucumber/cucumber";
import { describeConfigError, loadConfig } from "@tiguidou/config";
import { describeLoadError, loadExamSpecs } from "@tiguidou/exam-specs";
import assert from "node:assert/strict";

import { aSpecDocument } from "../builders";
import { parseExam } from "../parameters";
import type { TiguidouWorld } from "../world";

Given(
  "une spécification {string} version {string} sans date de vérification",
  function (this: TiguidouWorld, exam: string, version: string) {
    this.specDocuments.push(aSpecDocument({ exam: parseExam(exam), version, verified_on: null }));
  },
);

When("le système charge les spécifications d'examen", function (this: TiguidouWorld) {
  const config = loadConfig({ APP_ENV: this.appEnvSetting ?? "test" });
  if (!config.ok) throw new Error(`invalid scenario setup: ${describeConfigError(config.error)}`);
  this.specLoad = loadExamSpecs(this.specDocuments, {
    appEnv: config.value.appEnv,
    warn: (message) => this.warnings.push(message),
  });
});

Then("le chargement échoue avec le motif {string}", function (this: TiguidouWorld, motif: string) {
  assert.ok(this.specLoad?.ok === false, "the specs loaded (or were never loaded)");
  assert.equal(describeLoadError(this.specLoad.error), motif);
});

Then("le chargement réussit", function (this: TiguidouWorld) {
  assert.ok(this.specLoad, "the specs were never loaded");
  assert.ok(
    this.specLoad.ok,
    this.specLoad.ok ? "" : `loading failed: ${describeLoadError(this.specLoad.error)}`,
  );
});

Then("un avertissement {string} est journalisé", function (this: TiguidouWorld, warning: string) {
  assert.ok(
    this.warnings.some((logged) => logged.includes(warning)),
    `no warning containing "${warning}" in ${JSON.stringify(this.warnings)}`,
  );
});
