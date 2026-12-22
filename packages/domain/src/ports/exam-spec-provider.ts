import type { ExamSpec, TargetExam } from "../model/exam";
import type { Result } from "../result";

export type ExamSpecError = {
  readonly kind: "not_found";
  readonly exam: TargetExam;
  readonly version: string;
};

/**
 * The loaded exam specs. Unverified specs never reach staging or production: the loader refuses them at startup
 * (packages/exam-specs).
 */
export interface ExamSpecProvider {
  /** Every loaded version of an exam's spec. */
  list(exam: TargetExam): Promise<readonly ExamSpec[]>;
  /** A given version, e.g. the one an attempt started with. */
  get(exam: TargetExam, version: string): Promise<Result<ExamSpec, ExamSpecError>>;
}
