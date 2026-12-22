import type { ExamSpec, TargetExam } from "../model/exam";
import type { Result } from "../result";

export type ExamSpecError =
  | { readonly kind: "not_found"; readonly exam: TargetExam; readonly version: string | null }
  /** The spec has `verifiedOn: null` and the environment refuses unverified specs (staging, production). */
  | { readonly kind: "unverified"; readonly exam: TargetExam; readonly version: string };

export interface ExamSpecProvider {
  /** The given version, or the current one when omitted. */
  get(exam: TargetExam, version?: string): Promise<Result<ExamSpec, ExamSpecError>>;
}
