import { describe, expect, it } from "vitest";

import { aCalibrationMapping, anExamSpec } from "../builders";
import { FakeCalibrationProvider, FakeExamSpecProvider } from "./exam-and-calibration";

describe("FakeExamSpecProvider", () => {
  it("serves the last registered spec as the current one, or a given version", async () => {
    const specs = new FakeExamSpecProvider()
      .withSpec(anExamSpec({ version: "2026-01" }))
      .withSpec(anExamSpec({ version: "2027-01" }));

    expect(await specs.get("TCF_CANADA")).toMatchObject({ ok: true, value: { version: "2027-01" } });
    expect(await specs.get("TCF_CANADA", "2026-01")).toMatchObject({
      ok: true,
      value: { version: "2026-01" },
    });
    expect(await specs.get("TEF_CANADA")).toEqual({
      ok: false,
      error: { kind: "not_found", exam: "TEF_CANADA", version: null },
    });
  });

  it("refuses an unverified spec when told to behave like staging or production", async () => {
    const specs = new FakeExamSpecProvider().withSpec(anExamSpec({ verifiedOn: null }));
    expect((await specs.get("TCF_CANADA")).ok).toBe(true);

    specs.refuseUnverified();
    expect(await specs.get("TCF_CANADA")).toEqual({
      ok: false,
      error: { kind: "unverified", exam: "TCF_CANADA", version: "test" },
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
