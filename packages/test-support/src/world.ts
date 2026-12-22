import { World } from "@cucumber/cucumber";

import { FakeClock } from "./clock";
import type { Country } from "./parameters";

/**
 * Shared state of one scenario (docs/04 § Step definitions): the clock, and later the fakes, repositories,
 * current candidate and last result, added when the first scenario needs them.
 */
export class TiguidouWorld extends World {
  readonly clock = new FakeClock();
  /** Country of the candidate the scenario is about; sets the currency of {montant}. */
  candidateCountry: Country | undefined;
}
