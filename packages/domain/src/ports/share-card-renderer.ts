import type { Skill } from "../model/exam";
import type { NclcRange } from "../model/nclc";

/** What a verdict card shows; the domain decides the headline. Never a phone number. */
export interface ShareCard {
  readonly slug: string;
  readonly headline: string;
  readonly skill: Skill;
  readonly nclcRange: NclcRange;
  /** Shown only if the candidate chooses to (docs/03 `candidates.first_name`). */
  readonly firstName: string | null;
}

export interface ShareCardRenderer {
  /** Renders the card image and stores it; returns its storage key. */
  render(card: ShareCard): Promise<{ readonly key: string }>;
}
