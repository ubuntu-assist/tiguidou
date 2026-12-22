import { describe, expect, it } from "vitest";

import { DEFAULT_SCENARIO_INSTANT, FakeClock, FakeIdGenerator } from "./clock";

describe("FakeClock", () => {
  it("starts at the scenario instant, 2027-03-01 09:00 in Douala", () => {
    expect(DEFAULT_SCENARIO_INSTANT).toBe("2027-03-01T09:00:00+01:00");
    expect(new FakeClock().now().toISOString()).toBe("2027-03-01T08:00:00.000Z");
  });

  it("advances by milliseconds", () => {
    const clock = new FakeClock();
    clock.advance(1500);
    expect(clock.now().toISOString()).toBe("2027-03-01T08:00:01.500Z");
  });

  it("advances by a duration from a step", () => {
    const clock = new FakeClock();
    clock.advance({ value: 7, unit: "days" });
    expect(clock.now().toISOString()).toBe("2027-03-08T08:00:00.000Z");
    clock.advance({ value: 15, unit: "minutes" });
    expect(clock.now().toISOString()).toBe("2027-03-08T08:15:00.000Z");
  });

  it("advances by calendar months", () => {
    const clock = new FakeClock();
    clock.advance({ value: 12, unit: "months" });
    expect(clock.now().toISOString()).toBe("2028-03-01T08:00:00.000Z");
  });

  it("can be set to another instant", () => {
    const clock = new FakeClock();
    clock.set("2027-03-04T23:59:00+01:00");
    expect(clock.now().toISOString()).toBe("2027-03-04T22:59:00.000Z");
  });

  it("does not let callers move time by mutating the returned date", () => {
    const clock = new FakeClock();
    clock.now().setUTCFullYear(2030);
    expect(clock.now().toISOString()).toBe("2027-03-01T08:00:00.000Z");
  });

  it("rejects an invalid instant", () => {
    expect(() => new FakeClock("not a date")).toThrow(/Invalid instant/);
  });
});

describe("FakeIdGenerator", () => {
  it("returns scripted ids first, then a sequence", () => {
    const ids = new FakeIdGenerator();
    ids.willReturn("pay-42");
    expect([ids.next(), ids.next(), ids.next()]).toEqual(["pay-42", "id-1", "id-2"]);
  });
});
