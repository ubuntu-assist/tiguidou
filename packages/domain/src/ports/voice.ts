import type { AttemptId, CandidateId } from "../model/ids";

export interface ExamRoom {
  readonly roomName: string;
  /** Short-lived, room-scoped (`LIVEKIT_TOKEN_TTL_MIN`). */
  readonly candidateToken: string;
  readonly expiresAt: Date;
}

export interface VoiceRooms {
  createExamRoom(attempt: { readonly id: AttemptId; readonly candidateId: CandidateId }): Promise<ExamRoom>;
}

export interface SpeechTranscript {
  readonly text: string;
  /** 0–1, from the STT vendor. */
  readonly confidence: number;
}

export interface SpeechToText {
  transcribe(audio: Uint8Array): Promise<SpeechTranscript>;
}

export interface TextToSpeech {
  /** Audio chunks, streamed as the text is synthesised. */
  synthesize(text: string): AsyncIterable<Uint8Array>;
}
