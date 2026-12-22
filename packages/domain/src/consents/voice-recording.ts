/**
 * The consent shown before the first recording (docs/12 § Required copy). A changed text is a new version: every
 * granted consent records the version the candidate accepted.
 *
 * TODO(verify), launch-blocking: add « Elle ne sert jamais à entraîner les modèles d'autres entreprises. » as a new
 * version only once every chosen provider (Anthropic, STT, TTS, LiveKit, storage) contractually does not train on
 * our data; each vendor ADR must confirm it (docs/10).
 */
export const VOICE_RECORDING_CONSENT = {
  version: "voice_recording.v1",
  text:
    "Ta voix sera enregistrée pour évaluer ton oral. " +
    "Elle est traitée par nos prestataires techniques pour la transcription et l'évaluation. " +
    "L'enregistrement est conservé 90 jours, puis supprimé. " +
    "Tu peux en demander la suppression à tout moment dans tes paramètres.",
  accept: "J'accepte",
  decline: "Pas maintenant",
  /** Must match the text and the voice retention rule (docs/10). */
  retention: { days: 90 },
} as const;

export type VoiceConsentPrompt = typeof VOICE_RECORDING_CONSENT;
