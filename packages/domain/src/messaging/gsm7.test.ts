import { describe, expect, it } from "vitest";

import { fitsInOneSms, isGsm7Basic } from "./gsm7";

describe("isGsm7Basic", () => {
  it("accepts plain French with é, è, à, ù and straight apostrophes", () => {
    expect(isGsm7Basic("Reçu")).toBe(false); // Ç is in the set, ç is not
    expect(isGsm7Basic("ÇA")).toBe(true);
    expect(isGsm7Basic("Ton code : 482913. Il expire, c'est noté à 9 h 05 où tu es.")).toBe(true);
  });

  it.each(["même", "Tiguidou\u00A0:", "quelqu’un", "« code »", "10 €", "a\u202F!"])("refuses %j", (text) => {
    expect(isGsm7Basic(text)).toBe(false);
  });
});

describe("fitsInOneSms", () => {
  it("allows 160 basic characters, not 161", () => {
    expect(fitsInOneSms("a".repeat(160))).toBe(true);
    expect(fitsInOneSms("a".repeat(161))).toBe(false);
  });
});
