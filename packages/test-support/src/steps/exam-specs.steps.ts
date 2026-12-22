import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { describeConfigError, loadConfig } from "@tiguidou/config";
import {
  chooseExamSpec,
  convertRawScore,
  describeSpecChoiceError,
  type ExamSpecProvider,
  type NclcLevel,
} from "@tiguidou/domain";
import {
  describeLoadError,
  type ExamSpecCatalog,
  loadExamSpecs,
  type LoadResult,
} from "@tiguidou/exam-specs";
import assert from "node:assert/strict";

import { aSpecDocument } from "../builders";
import { parseExam, parseNclc, parseNiveau, parseSkill } from "../parameters";
import { VALID_SECRETS } from "../parameters";
import type { TiguidouWorld } from "../world";

Given(
  "une spécification {string} version {string} sans date de vérification",
  function (this: TiguidouWorld, exam: string, version: string) {
    this.specDocuments.push(aSpecDocument({ exam: parseExam(exam), version, verified_on: null }));
  },
);

Given(
  "une spécification {string} version {string} en vigueur depuis le {string}",
  function (this: TiguidouWorld, exam: string, version: string, effectiveFrom: string) {
    this.specDocuments.push(aSpecDocument({ exam: parseExam(exam), version, effective_from: effectiveFrom }));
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
  this.specLoad = loadSpecs(this);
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

When(
  "une passation {string} commence le {string}",
  async function (this: TiguidouWorld, exam: string, date: string) {
    const load = loadSpecs(this);
    if (!load.ok) throw new Error(`invalid scenario setup: ${describeLoadError(load.error)}`);
    const examSpecs: ExamSpecProvider = load.value;
    // A start date in a scenario means that day at the scenario's usual time, 09:00 in Douala.
    this.specChoice = await chooseExamSpec({ examSpecs })({
      exam: parseExam(exam),
      startedAt: new Date(`${date}T09:00:00+01:00`),
    });
  },
);

Then("elle utilise la spécification {string}", function (this: TiguidouWorld, version: string) {
  assert.ok(this.specChoice, "no attempt was started");
  assert.ok(
    this.specChoice.ok,
    this.specChoice.ok ? "" : `refused: ${describeSpecChoiceError(this.specChoice.error)}`,
  );
  assert.equal(this.specChoice.value.version, version);
});

Then("la passation est refusée avec le motif {string}", function (this: TiguidouWorld, motif: string) {
  assert.ok(this.specChoice?.ok === false, "the attempt was not refused (or never started)");
  assert.equal(describeSpecChoiceError(this.specChoice.error), motif);
});

/** Loads the scenario's spec documents as the system does at startup (APP_ENV "test" unless a step set it). */
function loadSpecs(world: TiguidouWorld): LoadResult<ExamSpecCatalog> {
  const config = loadConfig({ ...VALID_SECRETS, APP_ENV: world.appEnvSetting ?? "test" });
  if (!config.ok) throw new Error(`invalid scenario setup: ${describeConfigError(config.error)}`);
  return loadExamSpecs(world.specDocuments, {
    appEnv: config.value.appEnv,
    warn: (message) => world.warnings.push(message),
  });
}
