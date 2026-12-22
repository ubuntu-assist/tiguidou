import { describe, expect, it } from "vitest";

import { loadExamSpecs } from "./loader";
import { parseSpecYaml } from "./yaml";

const SPEC = `
exam: TCF_CANADA
version: 2026-01            # unquoted, still a string
effective_from: 2026-01-15
source: "test source"
verified_on: null
skills:
  EO:
    score_max: 20
    nclc:
      - { nclc: 10, min: 16, max: 20 }
`;

describe("parseSpecYaml", () => {
  it("keeps versions and dates as strings, so the loader accepts them", () => {
    const document = parseSpecYaml(SPEC);

    expect(document).toMatchObject({ version: "2026-01", effective_from: "2026-01-15", verified_on: null });
    expect(loadExamSpecs([document], { appEnv: "test", warn: () => undefined }).ok).toBe(true);
  });

  it("rejects a duplicated key", () => {
    expect(() => parseSpecYaml("version: 2026-01\nversion: 2027-02\n")).toThrow();
  });
});
