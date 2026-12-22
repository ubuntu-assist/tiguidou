import type {
  CalibrationError,
  CalibrationMapping,
  CalibrationProvider,
  ExamSpec,
  ExamSpecError,
  ExamSpecProvider,
  Result,
  TargetExam,
} from "@tiguidou/domain";
import { err, ok } from "@tiguidou/domain";

/**
 * Serves the specs a test registers; the last one registered for an exam is its current version.
 *
 *   specs.withSpec(anExamSpec({ verifiedOn: null }));
 *   specs.refuseUnverified();   // behave like staging and production
 */
export class FakeExamSpecProvider implements ExamSpecProvider {
  readonly #specs: ExamSpec[] = [];
  #refuseUnverified = false;

  withSpec(spec: ExamSpec): this {
    this.#specs.push(spec);
    return this;
  }

  refuseUnverified(): this {
    this.#refuseUnverified = true;
    return this;
  }

  get(exam: TargetExam, version?: string): Promise<Result<ExamSpec, ExamSpecError>> {
    const candidates = this.#specs.filter((spec) => spec.exam === exam);
    const spec =
      version === undefined
        ? candidates.at(-1)
        : candidates.find((candidate) => candidate.version === version);
    if (spec === undefined)
      return Promise.resolve(err({ kind: "not_found", exam, version: version ?? null }));
    if (this.#refuseUnverified && spec.verifiedOn === null) {
      return Promise.resolve(err({ kind: "unverified", exam, version: spec.version }));
    }
    return Promise.resolve(ok(spec));
  }
}

/**
 * Serves the mappings a test registers, keyed by prompt id and model id.
 *
 *   calibration.withMapping(aCalibrationMapping({ provisional: false, version: 2 }));
 */
export class FakeCalibrationProvider implements CalibrationProvider {
  readonly #mappings: CalibrationMapping[] = [];

  withMapping(mapping: CalibrationMapping): this {
    this.#mappings.push(mapping);
    return this;
  }

  mapping(promptId: string, modelId: string): Promise<Result<CalibrationMapping, CalibrationError>> {
    const found = this.#mappings.findLast(
      (mapping) => mapping.promptId === promptId && mapping.modelId === modelId,
    );
    return Promise.resolve(found === undefined ? err({ kind: "not_found", promptId, modelId }) : ok(found));
  }
}
