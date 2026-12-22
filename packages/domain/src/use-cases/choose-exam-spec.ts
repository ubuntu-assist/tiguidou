import type { ExamSpec, TargetExam } from "@tiguidou/exam-specs";

import type { ExamSpecProvider } from "../ports/exam-spec-provider";
import type { Result } from "../result";
import { type SpecChoiceError, specInEffect } from "../rules/spec-in-effect";

export interface ChooseExamSpecInput {
  readonly exam: TargetExam;
  readonly startedAt: Date;
}

/** Which spec version an attempt starting now uses; the attempt then keeps that version (docs/02). */
export const chooseExamSpec =
  (deps: { readonly examSpecs: ExamSpecProvider }) =>
  async (input: ChooseExamSpecInput): Promise<Result<ExamSpec, SpecChoiceError>> =>
    specInEffect(await deps.examSpecs.list(input.exam), input.exam, input.startedAt);
