import { describe, expect, it } from "vitest";

import { formatTime } from "./time";

describe("formatTime", () => {
  it.each([
    ["2027-03-01T09:00:00Z", "CM", "10 h 00"],
    ["2027-03-01T09:00:00Z", "CI", "9 h 00"],
    ["2027-03-01T08:05:00+01:00", "CM", "8 h 05"],
    ["2027-03-01T23:30:00Z", "CM", "0 h 30"],
  ] as const)("%s in %s is « %s »", (instant, country, expected) => {
    expect(formatTime(new Date(instant), country)).toBe(expected);
  });
});
