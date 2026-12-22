import { describe, expect, it } from "vitest";

import { err, ok } from "./index";

describe("Result", () => {
  it("wraps a value", () => {
    expect(ok(3)).toEqual({ ok: true, value: 3 });
  });

  it("wraps an expected failure", () => {
    expect(err({ kind: "not_found" })).toEqual({ ok: false, error: { kind: "not_found" } });
  });
});
