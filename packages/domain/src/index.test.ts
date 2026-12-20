import { describe, expect, it } from "vitest";

import { packageName } from "./index";

describe("@tiguidou/domain", () => {
  it("is wired into the workspace", () => {
    expect(packageName).toBe("@tiguidou/domain");
  });
});
