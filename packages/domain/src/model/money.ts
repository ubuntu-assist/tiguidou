import type { Currency } from "./country";

/** An integer amount in the currency's minor unit (XAF and XOF have none: 2 500 FCFA = 2500). Never a float. */
export interface Money {
  readonly amount: number;
  readonly currency: Currency;
}
