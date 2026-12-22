import { VOICE_RECORDING_CONSENT, type VoiceConsentPrompt } from "../consents/voice-recording";
import type { AttemptId, CandidateId } from "../model/ids";
import type { IdGenerator } from "../ports/clock";
import type { ConsentRepository } from "../ports/repositories";
import type { ExamRoom, VoiceRooms } from "../ports/voice";

export interface StartOralAttemptInput {
  readonly candidateId: CandidateId;
}

export type StartOralAttemptOutcome =
  /** No accepted voice consent: nothing is recorded until the candidate accepts (docs/10). */
  | { readonly kind: "consent_required"; readonly consent: VoiceConsentPrompt }
  | { readonly kind: "started"; readonly attemptId: AttemptId; readonly room: ExamRoom };

export interface StartOralAttemptDeps {
  readonly consents: ConsentRepository;
  readonly voiceRooms: VoiceRooms;
  readonly ids: IdGenerator;
}

/**
 * Starts an oral task (docs/03 § Oral session flow). The voice consent comes first: an accepted consent lasts until
 * revoked; without one, the consent text is presented and no room (so no recording) is created. Entitlement,
 * fair-use and exam-spec checks and attempt persistence arrive with their scenarios.
 */
export const startOralAttempt =
  (deps: StartOralAttemptDeps) =>
  async (input: StartOralAttemptInput): Promise<StartOralAttemptOutcome> => {
    const consent = await deps.consents.findActive(input.candidateId, "voice_recording");
    if (consent === null) return { kind: "consent_required", consent: VOICE_RECORDING_CONSENT };

    const attemptId = deps.ids.next() as AttemptId;
    const room = await deps.voiceRooms.createExamRoom({ id: attemptId, candidateId: input.candidateId });
    return { kind: "started", attemptId, room };
  };
