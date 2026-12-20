import { describe, expect, it } from "vitest";

import { packageName } from "./index";

describe("@tiguidou/exam-specs", () => {
  it("is wired into the workspace", () => {
    expect(packageName).toBe("@tiguidou/exam-specs");
  });
});
