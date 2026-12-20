import { describe, expect, it } from "vitest";

import { packageName } from "./index";

describe("@tiguidou/test-support", () => {
  it("is wired into the workspace", () => {
    expect(packageName).toBe("@tiguidou/test-support");
  });
});
