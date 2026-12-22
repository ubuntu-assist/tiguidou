import { describe, expect, it } from "vitest";

import { aCalibrationMapping, anExamSpec } from "../builders";
import { FakeCalibrationProvider, FakeExamSpecProvider } from "./exam-and-calibration";

describe("FakeExamSpecProvider", () => {
  it("lists the registered versions of an exam and gets one by version", async () => {
    const specs = new FakeExamSpecProvider()
      .withSpec(anExamSpec({ version: "2026-01" }))
      .withSpec(anExamSpec({ version: "2027-02", effectiveFrom: "2027-03-10" }))
      .withSpec(anExamSpec({ exam: "TEF_CANADA", version: "2026-01" }));

    expect((await specs.list("TCF_CANADA")).map((spec) => spec.version)).toEqual(["2026-01", "2027-02"]);
    expect(await specs.get("TCF_CANADA", "2027-02")).toMatchObject({
      ok: true,
      value: { effectiveFrom: "2027-03-10" },
    });
    expect(await specs.get("TEF_CANADA", "2027-02")).toEqual({
      ok: false,
      error: { kind: "not_found", exam: "TEF_CANADA", version: "2027-02" },
    });
  });
});

describe("FakeCalibrationProvider", () => {
  it("serves the mapping registered for a prompt and model", async () => {
    const calibration = new FakeCalibrationProvider().withMapping(aCalibrationMapping({ version: 2 }));

    expect(await calibration.mapping("grader.oral", "test-grader-model")).toMatchObject({
      ok: true,
      value: { version: 2, provisional: true },
    });
    expect((await calibration.mapping("grader.oral", "other-model")).ok).toBe(false);
  });
});
