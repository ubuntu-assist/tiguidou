import { describe, expect, it } from "vitest";

import { IMMIGRATION_ADVICE_PHRASES } from "./content-policy";

describe("IMMIGRATION_ADVICE_PHRASES", () => {
  it("lists the phrases reviewers flagged, without duplicates", () => {
    expect(IMMIGRATION_ADVICE_PHRASES).toContain("tu auras ta résidence permanente");
    expect(new Set(IMMIGRATION_ADVICE_PHRASES).size).toBe(IMMIGRATION_ADVICE_PHRASES.length);
  });
});
