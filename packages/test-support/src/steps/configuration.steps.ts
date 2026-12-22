import { Given, Then, When } from "@cucumber/cucumber";
import { describeConfigError, loadConfig } from "@tiguidou/config";
import assert from "node:assert/strict";

import { appEnvSetting } from "../parameters";
import { VALID_SECRETS } from "../parameters";
import type { TiguidouWorld } from "../world";

Given("l'environnement {string}", function (this: TiguidouWorld, name: string) {
  this.appEnvSetting = appEnvSetting(name);
});

When("le système démarre", function (this: TiguidouWorld) {
  this.startup = loadConfig({ ...VALID_SECRETS, APP_ENV: this.appEnvSetting });
});

Then("le démarrage échoue avec le motif {string}", function (this: TiguidouWorld, motif: string) {
  assert.ok(this.startup?.ok === false, "the system started (or was never started)");
  assert.equal(describeConfigError(this.startup.error), motif);
});

Then("le démarrage réussit", function (this: TiguidouWorld) {
  assert.ok(this.startup, "the system has not been started");
  assert.ok(
    this.startup.ok,
    this.startup.ok ? "" : `startup failed: ${describeConfigError(this.startup.error)}`,
  );
});
