import type { ExamSpec } from "@tiguidou/exam-specs";
import { describe, expect, it } from "vitest";

import { describeSpecChoiceError, specInEffect } from "./spec-in-effect";

const spec = (version: string, effectiveFrom: string, exam: ExamSpec["exam"] = "TCF_CANADA"): ExamSpec => ({
  exam,
  version,
  effectiveFrom,
  source: "test",
  verifiedOn: "2026-02-01",
  tasks: [],
  skills: {},
});

const SPECS = [
  spec("2027-02", "2027-03-10"),
  spec("2026-01", "2026-01-15"),
  spec("2026-06", "2026-07-01", "TEF_CANADA"),
];

describe("specInEffect", () => {
  it.each([
    ["2027-03-09T23:59:59Z", "2026-01"],
    ["2027-03-10T00:00:00Z", "2027-02"],
    ["2026-01-15T00:00:00Z", "2026-01"],
    ["2030-01-01T12:00:00Z", "2027-02"],
  ])("picks the latest spec in effect at %s", (startedAt, version) => {
    expect(specInEffect(SPECS, "TCF_CANADA", new Date(startedAt))).toMatchObject({
      ok: true,
      value: { version },
    });
  });

  it("compares calendar dates in UTC: 23:30 on 9 March in Douala is still 9 March", () => {
    expect(specInEffect(SPECS, "TCF_CANADA", new Date("2027-03-09T23:30:00+01:00"))).toMatchObject({
      ok: true,
      value: { version: "2026-01" },
    });
  });

  it("only looks at specs of the attempt's exam", () => {
    expect(specInEffect(SPECS, "TEF_CANADA", new Date("2027-01-01T00:00:00Z"))).toMatchObject({
      ok: true,
      value: { version: "2026-06" },
    });
  });

  it("refuses when no spec is in effect yet", () => {
    expect(specInEffect(SPECS, "TCF_CANADA", new Date("2026-01-14T12:00:00Z"))).toEqual({
      ok: false,
      error: { kind: "none_in_effect", exam: "TCF_CANADA", date: "2026-01-14" },
    });
    expect(specInEffect([], "TEF_CANADA", new Date("2026-01-14T12:00:00Z")).ok).toBe(false);
  });

  it("prefers the later version name when two versions take effect the same day", () => {
    const sameDay = [spec("2027-02", "2027-03-10"), spec("2027-02b", "2027-03-10")];
    expect(specInEffect(sameDay, "TCF_CANADA", new Date("2027-04-01T00:00:00Z"))).toMatchObject({
      ok: true,
      value: { version: "2027-02b" },
    });
  });

  it("explains the refusal in French", () => {
    expect(describeSpecChoiceError({ kind: "none_in_effect", exam: "TCF_CANADA", date: "2026-01-14" })).toBe(
      "aucune spécification en vigueur : TCF_CANADA au 2026-01-14",
    );
  });
});
