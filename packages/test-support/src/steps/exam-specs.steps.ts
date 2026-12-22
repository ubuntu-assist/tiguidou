import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { describeConfigError, loadConfig } from "@tiguidou/config";
import { convertRawScore, type NclcLevel } from "@tiguidou/domain";
import { describeLoadError, loadExamSpecs } from "@tiguidou/exam-specs";
import assert from "node:assert/strict";

import { aSpecDocument } from "../builders";
import { parseExam, parseNclc, parseNiveau, parseSkill } from "../parameters";
import type { TiguidouWorld } from "../world";

Given(
  "une spécification {string} version {string} sans date de vérification",
  function (this: TiguidouWorld, exam: string, version: string) {
    this.specDocuments.push(aSpecDocument({ exam: parseExam(exam), version, verified_on: null }));
  },
);

Given(
  "une spécification {string} version {string} dont la table NCLC en {string} est:",
  function (this: TiguidouWorld, exam: string, version: string, skill: string, table: DataTable) {
    const rows = nclcRows(table);
    this.specDocuments.push(
      aSpecDocument({
        exam: parseExam(exam),
        version,
        // The scenario does not state the scale: its top is the table's top (the scale rule is unit-tested).
        skills: { [parseSkill(skill)]: { score_max: Math.max(...rows.map((row) => row.max)), nclc: rows } },
      }),
    );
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

/** Rows of a « | nclc | min | max | » table, as integers. */
function nclcRows(table: DataTable): { nclc: NclcLevel; min: number; max: number }[] {
  return table.hashes().map((row) => ({
    nclc: parseNclc(row["nclc"] ?? "").level,
    min: integer(row["min"]),
    max: integer(row["max"]),
  }));
}

function integer(cell: string | undefined): number {
  const value = Number(cell);
  if (cell === undefined || cell.trim() === "" || !Number.isInteger(value)) {
    throw new Error(`Expected an integer in the NCLC table, got "${String(cell)}"`);
  }
  return value;
}

Given(
  "la table NCLC de test suivante pour {string} en {string}:",
  function (this: TiguidouWorld, exam: string, skill: string, table: DataTable) {
    parseExam(exam);
    parseSkill(skill);
    this.nclcTable = nclcRows(table).map((row) => ({
      nclc: row.nclc,
      minScore: row.min,
      maxScore: row.max,
    }));
  },
);

When(
  "je convertis la note brute {note} sur {int}",
  function (this: TiguidouWorld, note: number, scoreMax: number) {
    assert.ok(this.nclcTable, "no NCLC table given");
    this.conversion = convertRawScore({ scoreMax, nclcTable: this.nclcTable }, note);
  },
);

Then("le niveau obtenu est {string}", function (this: TiguidouWorld, niveau: string) {
  assert.ok(this.conversion, "no conversion was made");
  assert.deepEqual(this.conversion, { ok: true, value: parseNiveau(niveau) });
});
