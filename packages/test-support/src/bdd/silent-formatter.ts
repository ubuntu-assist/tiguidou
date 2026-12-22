import { Formatter } from "@cucumber/cucumber";

/** Prints nothing: the BDD runner prints its own report (counts per feature and baseline verdict). */
export default class SilentFormatter extends Formatter {
  static override readonly documentation = "Prints nothing; used by the Tiguidou BDD runner.";
}
