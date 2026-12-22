import { describe, expect, it } from "vitest";

import { ExamSpecCatalog } from "./loader";
import type { ExamSpec } from "./types";

const spec = (exam: ExamSpec["exam"], version: string): ExamSpec => ({
  exam,
  version,
  effectiveFrom: "2026-01-15",
  source: "test",
  verifiedOn: "2026-02-01",
  tasks: [],
  skills: {},
});

const catalog = new ExamSpecCatalog([
  spec("TCF_CANADA", "2026-01"),
  spec("TCF_CANADA", "2027-02"),
  spec("TEF_CANADA", "2026-01"),
]);

describe("ExamSpecCatalog (the domain's ExamSpecProvider)", () => {
  it("lists an exam's versions", async () => {
    expect((await catalog.list("TCF_CANADA")).map((found) => found.version)).toEqual(["2026-01", "2027-02"]);
  });

  it("gets a given version", async () => {
    expect(await catalog.get("TEF_CANADA", "2026-01")).toMatchObject({
      ok: true,
      value: { exam: "TEF_CANADA" },
    });
    expect(await catalog.get("TEF_CANADA", "2027-02")).toEqual({
      ok: false,
      error: { kind: "not_found", exam: "TEF_CANADA", version: "2027-02" },
    });
  });
});
