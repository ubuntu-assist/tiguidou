import type { TurnInstruction } from "@tiguidou/domain";
import { describe, expect, it } from "vitest";

import { attemptId, criteriaRatings } from "../builders";
import { FakeExaminerModel, FakeGrader } from "./ai";

const instruction = (overrides: Partial<TurnInstruction> = {}): TurnInstruction => ({
  attemptId: attemptId("attempt-1"),
  exam: "TCF_CANADA",
  taskCode: "TCF_EO_T2",
  transcript: [],
  detailFollowUpRequired: false,
  constraint: "allowed",
  closing: false,
  ...overrides,
});

const collect = async (chunks: AsyncIterable<string>): Promise<string> => {
  let text = "";
  for await (const chunk of chunks) text += chunk;
  return text;
};

describe("FakeExaminerModel", () => {
  it("says the scripted turns in order, streamed in chunks, then a neutral prompt", async () => {
    const examiner = new FakeExaminerModel().willSay("Le samedi, c'est complet.");

    const chunks: string[] = [];
    for await (const chunk of examiner.nextTurn(instruction())) chunks.push(chunk);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join("")).toBe("Le samedi, c'est complet.");
    expect(await collect(examiner.nextTurn(instruction()))).toBe("Très bien. Continuez, je vous écoute.");
  });

  it("records the instructions the domain gave", async () => {
    const examiner = new FakeExaminerModel();
    await collect(examiner.nextTurn(instruction({ detailFollowUpRequired: true, constraint: "required" })));

    expect(examiner.instructions.at(-1)).toMatchObject({
      detailFollowUpRequired: true,
      constraint: "required",
    });
  });

  it("classifies turns as scripted, neutral by default", async () => {
    const examiner = new FakeExaminerModel().willClassify({
      followUpType: "constraint",
      constraintIntroduced: true,
      targetsArgument: false,
    });

    expect(await examiner.classifyTurn(instruction(), "Le samedi, c'est complet.")).toMatchObject({
      constraintIntroduced: true,
    });
    expect(await examiner.classifyTurn(instruction(), "D'accord.")).toMatchObject({
      followUpType: "neutral_prompt",
      constraintIntroduced: false,
    });
  });
});

describe("FakeGrader", () => {
  const oral = {
    attemptId: attemptId("attempt-1"),
    exam: "TCF_CANADA" as const,
    taskCode: "TCF_EO_T2",
    transcript: [],
    audioFeatures: null,
    recitation: null,
  };

  it("returns one scripted sample per call and records the inputs", async () => {
    const grader = new FakeGrader().willRate(
      criteriaRatings({ grammar: 2 }),
      criteriaRatings({ grammar: 4 }),
    );

    const first = await grader.gradeOral(oral);
    const second = await grader.gradeOral(oral);
    expect(first.ok && first.value.criteria.grammar?.band).toBe(2);
    expect(second.ok && second.value.criteria.grammar?.band).toBe(4);
    expect(grader.oralInputs).toHaveLength(2);
  });

  it("returns a scripted failure", async () => {
    const grader = new FakeGrader().willFail({ kind: "invalid_output", detail: "no evidence" });

    expect(await grader.gradeWriting({ ...oral, taskCode: "TCF_EE_T1", text: "Bonjour" })).toEqual({
      ok: false,
      error: { kind: "invalid_output", detail: "no evidence" },
    });
  });

  it("fails the test when nothing is scripted", async () => {
    await expect(new FakeGrader().gradeOral(oral)).rejects.toThrow(/no rating scripted/);
  });
});

describe("criteriaRatings builder", () => {
  it("rates the oral tâche 2 criteria at band 3 unless told otherwise, null where a criterion does not apply", () => {
    const ratings = criteriaRatings({ grammar: 2, interaction: null });

    expect(Object.keys(ratings.criteria)).toHaveLength(7);
    expect(ratings.criteria.grammar?.band).toBe(2);
    expect(ratings.criteria.coherence?.band).toBe(3);
    expect(ratings.criteria.interaction).toBeNull();
  });

  it("rates another set of criteria", () => {
    const writing = criteriaRatings(
      {},
      { only: ["task_achievement", "coherence", "lexicon", "grammar", "register_and_format"] },
    );
    expect(Object.keys(writing.criteria)).toHaveLength(5);
  });
});
