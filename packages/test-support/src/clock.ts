/** The instant every scenario starts at, unless a step sets another one (docs/04). */
export const DEFAULT_SCENARIO_INSTANT = "2027-03-01T09:00:00+01:00";

/**
 * Controllable clock for scenarios. It will implement the domain `Clock` port once that port exists
 * (Prompt 0.4); until then it only needs to tell the time and move it.
 */
export class FakeClock {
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

  advanceBy(milliseconds: number): void {
    this.#now = new Date(this.#now.getTime() + milliseconds);
  }
}

function parseInstant(instant: string): Date {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid instant for FakeClock: "${instant}"`);
  }
  return date;
}
