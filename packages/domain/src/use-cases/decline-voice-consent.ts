import type { Skill } from "../model/exam";

export interface VoiceConsentDeclined {
  readonly kind: "declined";
  /** Skills that need no recording, offered instead of the oral task. */
  readonly alternatives: readonly Skill[];
}

/**
 * The candidate answers « Pas maintenant » to the voice consent. The refusal applies only to this attempt: nothing is
 * stored, so the consent is asked again at the next oral start (docs/12).
 */
export function declineVoiceConsent(): VoiceConsentDeclined {
  return { kind: "declined", alternatives: ["EE", "CE", "CO"] };
}
