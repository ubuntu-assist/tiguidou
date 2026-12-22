import type { ExamSpec } from "@tiguidou/exam-specs";
import { describe, expect, it } from "vitest";

import type { ExamSpecProvider } from "../ports/exam-spec-provider";
import { err, ok } from "../result";
import { chooseExamSpec } from "./choose-exam-spec";

const spec = (version: string, effectiveFrom: string): ExamSpec => ({
  exam: "TCF_CANADA",
  version,
  effectiveFrom,
  source: "test",
  verifiedOn: null,
  tasks: [],
  skills: {},
});

const provider = (specs: ExamSpec[]): ExamSpecProvider => ({
  list: (exam) => Promise.resolve(specs.filter((candidate) => candidate.exam === exam)),
  get: (exam, version) => {
    const found = specs.find((candidate) => candidate.exam === exam && candidate.version === version);
    return Promise.resolve(found === undefined ? err({ kind: "not_found", exam, version }) : ok(found));
  },
});

describe("chooseExamSpec", () => {
  it("gives the spec in effect when the attempt starts", async () => {
    const choose = chooseExamSpec({
      examSpecs: provider([spec("2026-01", "2026-01-15"), spec("2027-02", "2027-03-10")]),
    });

    expect(await choose({ exam: "TCF_CANADA", startedAt: new Date("2027-03-10T08:00:00Z") })).toMatchObject({
      ok: true,
      value: { version: "2027-02" },
    });
  });

  it("refuses when none is in effect", async () => {
    const choose = chooseExamSpec({ examSpecs: provider([spec("2026-01", "2026-01-15")]) });

    expect(await choose({ exam: "TCF_CANADA", startedAt: new Date("2026-01-14T08:00:00Z") })).toMatchObject({
      ok: false,
      error: { kind: "none_in_effect" },
    });
  });
});
