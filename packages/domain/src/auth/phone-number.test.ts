import { describe, expect, it } from "vitest";

import { describePhoneNumberError, normalisePhoneNumber } from "./phone-number";

describe("normalisePhoneNumber", () => {
  it("turns a Cameroonian national number (9 digits) into E.164", () => {
    expect(normalisePhoneNumber("6 77 12 34 56", "CM")).toEqual({
      ok: true,
      value: { phone: "+237677123456", country: "CM" },
    });
  });

  it("turns an Ivorian national number (10 digits) into E.164", () => {
    expect(normalisePhoneNumber("07 08 12 34 56", "CI")).toEqual({
      ok: true,
      value: { phone: "+2250708123456", country: "CI" },
    });
  });

  it.each(["677.12.34.56", "6-77-12-34-56", "6\u00A077\u202F12 34 56", "\t677123456 "])(
    "ignores spaces, dots and dashes: %j",
    (raw) => {
      expect(normalisePhoneNumber(raw, "CM")).toEqual({
        ok: true,
        value: { phone: "+237677123456", country: "CM" },
      });
    },
  );

  it.each([
    ["+237 6 77 12 34 56", "CM", "+237677123456"],
    ["00237 6 77 12 34 56", "CM", "+237677123456"],
    ["+237.677.12.34.56", "CM", "+237677123456"],
    ["+225 07 08 12 34 56", "CI", "+2250708123456"],
    ["00225-07-08-12-34-56", "CI", "+2250708123456"],
    ["237677123456", "CM", "+237677123456"],
    ["237 6 77 12 34 56", "CM", "+237677123456"],
    ["2250708123456", "CI", "+2250708123456"],
    ["225 07 08 12 34 56", "CI", "+2250708123456"],
  ] as const)(
    "accepts the international prefix + or 00, or the bare calling code: %s",
    (raw, country, phone) => {
      expect(normalisePhoneNumber(raw, country)).toEqual({ ok: true, value: { phone, country } });
    },
  );

  it.each([
    ["6 77 12 34 5", "CM"],
    ["6 77 12 34 567", "CM"],
    ["6 77 12 AB 56", "CM"],
    ["+237 6 77 12 34", "CM"],
    ["07 08 12 34 5", "CI"],
    ["+225 7 08 12 34 56", "CI"],
    ["07 O8 12 34 56", "CI"],
    ["", "CM"],
    ["+", "CM"],
    ["23767712345", "CM"],
    ["225070812345", "CI"],
  ] as const)("refuses %j as invalid (%s)", (raw, country) => {
    expect(normalisePhoneNumber(raw, country)).toEqual({ ok: false, error: { kind: "invalid" } });
  });

  it.each(["+33 6 12 34 56 78", "0033 6 12 34 56 78", "+221 77 123 45 67"])(
    "refuses %j: not a launch country",
    (raw) => {
      expect(normalisePhoneNumber(raw, "CM")).toEqual({ ok: false, error: { kind: "unsupported_country" } });
    },
  );
});

describe("numbers of the other launch country", () => {
  it.each([
    ["+225 07 08 12 34 56", "CM", "+2250708123456", "CI"],
    ["2250708123456", "CM", "+2250708123456", "CI"],
    ["237677123456", "CI", "+237677123456", "CM"],
  ] as const)("accepts %s typed in %s, with the number's country", (raw, chosen, phone, country) => {
    expect(normalisePhoneNumber(raw, chosen)).toEqual({ ok: true, value: { phone, country } });
  });
});

describe("describePhoneNumberError", () => {
  it("gives the approved copy (docs/12)", () => {
    expect(describePhoneNumberError({ kind: "invalid" })).toBe("Ce numéro n'est pas valide.");
    expect(describePhoneNumberError({ kind: "unsupported_country" })).toBe(
      "Tiguidou est disponible au Cameroun et en Côte d'Ivoire pour l'instant.",
    );
  });
});
