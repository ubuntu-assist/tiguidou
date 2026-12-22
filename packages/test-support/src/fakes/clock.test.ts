import { describe, expect, it } from "vitest";

import { DEFAULT_SCENARIO_INSTANT, FakeClock } from "./clock";

describe("FakeClock", () => {
  it("starts on 1 March 2027 at 9:00 in Douala (08:00 UTC)", () => {
    expect(new FakeClock().now().toISOString()).toBe("2027-03-01T08:00:00.000Z");
    expect(DEFAULT_SCENARIO_INSTANT).toBe("2027-03-01T09:00:00+01:00");
  });

  it("can be set and advanced", () => {
    const clock = new FakeClock();
    clock.set("2027-02-28T23:30:00Z");
    clock.advanceBy(60 * 60 * 1000);
    expect(clock.now().toISOString()).toBe("2027-03-01T00:30:00.000Z");
  });

  it("returns a copy, so callers cannot move time", () => {
    const clock = new FakeClock();
    clock.now().setFullYear(2030);
    expect(clock.now().getUTCFullYear()).toBe(2027);
  });

  it("rejects an invalid instant", () => {
    expect(() => new FakeClock("not a date")).toThrow(/Invalid instant/);
  });
});
