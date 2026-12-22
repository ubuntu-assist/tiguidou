import type {
  CriteriaRatings,
  ExaminerModel,
  Grader,
  GraderError,
  OralGradingInput,
  Result,
  TurnInstruction,
  TurnMetadata,
  WritingGradingInput,
} from "@tiguidou/domain";
import { err, ok } from "@tiguidou/domain";

const NEUTRAL_TURN = "Très bien. Continuez, je vous écoute.";
const NEUTRAL_METADATA: TurnMetadata = {
  followUpType: "neutral_prompt",
  constraintIntroduced: false,
  targetsArgument: false,
};

/**
 * Says the scripted turns in order, then a neutral prompt. Records every instruction it received, so a test can
 * check what the domain asked for (a detail follow-up, the constraint, the closing).
 *
 *   examiner.willSay("Le samedi, c'est complet.");
 *   examiner.willClassify({ followUpType: "constraint", constraintIntroduced: true, targetsArgument: false });
 *   examiner.instructions.at(-1)?.detailFollowUpRequired
 */
export class FakeExaminerModel implements ExaminerModel {
  readonly instructions: TurnInstruction[] = [];
  readonly classified: { instruction: TurnInstruction; examinerText: string }[] = [];
  readonly #turns: string[] = [];
  readonly #metadata: TurnMetadata[] = [];

  willSay(...turns: string[]): this {
    this.#turns.push(...turns);
    return this;
  }

  willClassify(...metadata: TurnMetadata[]): this {
    this.#metadata.push(...metadata);
    return this;
  }

  async *nextTurn(instruction: TurnInstruction): AsyncIterable<string> {
    this.instructions.push(instruction);
    const text = this.#turns.shift() ?? NEUTRAL_TURN;
    // Streamed word by word, like the real model streams tokens.
    for (const chunk of text.match(/\S+\s*/g) ?? []) {
      await Promise.resolve();
      yield chunk;
    }
  }

  classifyTurn(instruction: TurnInstruction, examinerText: string): Promise<TurnMetadata> {
    this.classified.push({ instruction, examinerText });
    return Promise.resolve(this.#metadata.shift() ?? NEUTRAL_METADATA);
  }
}

type GraderReply = Result<CriteriaRatings, GraderError>;

/**
 * Returns the scripted samples in order (one per call: the domain samples the grader several times). Grading with
 * nothing scripted fails the test, so a scenario always states the ratings it relies on.
 *
 *   grader.willRate(criteriaRatings({ grammar: 2 }), criteriaRatings({ grammar: 3 }));
 *   grader.willFail({ kind: "invalid_output", detail: "no evidence" });
 */
export class FakeGrader implements Grader {
  readonly oralInputs: OralGradingInput[] = [];
  readonly writingInputs: WritingGradingInput[] = [];
  readonly #replies: GraderReply[] = [];

  willRate(...samples: CriteriaRatings[]): this {
    this.#replies.push(...samples.map((sample) => ok(sample)));
    return this;
  }

  willFail(error: GraderError): this {
    this.#replies.push(err(error));
    return this;
  }

  gradeOral(input: OralGradingInput): Promise<GraderReply> {
    this.oralInputs.push(input);
    return this.#nextReply();
  }

  gradeWriting(input: WritingGradingInput): Promise<GraderReply> {
    this.writingInputs.push(input);
    return this.#nextReply();
  }

  #nextReply(): Promise<GraderReply> {
    const reply = this.#replies.shift();
    if (reply === undefined) {
      return Promise.reject(
        new Error("FakeGrader: no rating scripted. Call grader.willRate(...) or grader.willFail(...) first."),
      );
    }
    return Promise.resolve(reply);
  }
}
