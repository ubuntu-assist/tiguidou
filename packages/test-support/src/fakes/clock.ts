import type { Clock, IdGenerator } from "@tiguidou/domain";

import type { DurationValue } from "../parameters";

/** The instant every scenario starts at, unless a step sets another one (docs/04). */
export const DEFAULT_SCENARIO_INSTANT = "2027-03-01T09:00:00+01:00";

const MS_PER_UNIT = { seconds: 1000, minutes: 60_000, hours: 3_600_000, days: 86_400_000 } as const;

/**
 * A clock that only moves when the test says so.
 *
 *   clock.set("2027-03-04T23:59:00+01:00");
 *   clock.advance({ value: 7, unit: "days" });   // or clock.advance(1500) for milliseconds
 */
export class FakeClock implements Clock {
  #now: Date;

  constructor(instant: string = DEFAULT_SCENARIO_INSTANT) {
    this.#now = parseInstant(instant);
  }

  now(): Date {
    return new Date(this.#now.getTime());
  }

  set(instant: string): void {
    this.#now = parseInstant(instant);
  }

  /** Moves time forward by milliseconds or by a duration from a step ({durée}). Months are calendar months (UTC). */
  advance(by: number | DurationValue): void {
    if (typeof by === "number") {
      this.#now = new Date(this.#now.getTime() + by);
    } else if (by.unit === "months") {
      const next = new Date(this.#now.getTime());
      next.setUTCMonth(next.getUTCMonth() + by.value);
      this.#now = next;
    } else {
      this.#now = new Date(this.#now.getTime() + by.value * MS_PER_UNIT[by.unit]);
    }
  }
}

function parseInstant(instant: string): Date {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid instant for FakeClock: "${instant}"`);
  }
  return date;
}

/**
 * Predictable ids: "id-1", "id-2"… or the ones the test scripts first.
 *
 *   ids.willReturn("pay-42");   // next() → "pay-42", then "id-1"
 */
export class FakeIdGenerator implements IdGenerator {
  readonly #scripted: string[] = [];
  #counter = 0;

  willReturn(...ids: string[]): void {
    this.#scripted.push(...ids);
  }

  next(): string {
    const scripted = this.#scripted.shift();
    if (scripted !== undefined) return scripted;
    this.#counter += 1;
    return `id-${String(this.#counter)}`;
  }
}
