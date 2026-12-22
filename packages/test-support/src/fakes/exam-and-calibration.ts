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
 * Serves the specs a test registers (the real adapter is ExamSpecCatalog from @tiguidou/exam-specs).
 *
 *   specs.withSpec(anExamSpec({ version: "2027-02", effectiveFrom: "2027-03-10" }));
 */
export class FakeExamSpecProvider implements ExamSpecProvider {
  readonly #specs: ExamSpec[] = [];

  withSpec(spec: ExamSpec): this {
    this.#specs.push(spec);
    return this;
  }

  list(exam: TargetExam): Promise<readonly ExamSpec[]> {
    return Promise.resolve(this.#specs.filter((spec) => spec.exam === exam));
  }

  get(exam: TargetExam, version: string): Promise<Result<ExamSpec, ExamSpecError>> {
    const spec = this.#specs.find((candidate) => candidate.exam === exam && candidate.version === version);
    return Promise.resolve(spec === undefined ? err({ kind: "not_found", exam, version }) : ok(spec));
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
