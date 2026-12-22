import { describe, expect, it } from "vitest";

import * as examSpecs from "./index";

describe("@tiguidou/exam-specs", () => {
  it("exposes the loader and the YAML parser", () => {
    expect(typeof examSpecs.loadExamSpecs).toBe("function");
    expect(typeof examSpecs.parseSpecYaml).toBe("function");
  });
});
