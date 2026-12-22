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
});
