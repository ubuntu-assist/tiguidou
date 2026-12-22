export interface Clock {
  now(): Date;
}

/** Produces unique ids; the caller brands them (e.g. `ids.next() as AttemptId`). */
export interface IdGenerator {
  next(): string;
}
