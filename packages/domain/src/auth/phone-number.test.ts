import { describe, expect, it } from "vitest";

import { normalisePhoneNumber } from "./phone-number";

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
  ] as const)("accepts the international prefix + or 00: %s", (raw, country, phone) => {
    expect(normalisePhoneNumber(raw, country)).toEqual({ ok: true, value: { phone, country } });
  });
});
