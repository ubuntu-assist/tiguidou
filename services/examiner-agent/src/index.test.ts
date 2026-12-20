import { describe, expect, it } from "vitest";

import { packageName } from "./index";

describe("@tiguidou/examiner-agent", () => {
  it("is wired into the workspace", () => {
    expect(packageName).toBe("@tiguidou/examiner-agent");
  });
});
