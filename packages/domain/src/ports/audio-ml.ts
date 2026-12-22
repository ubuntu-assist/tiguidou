import type { AudioFeatures, RecitationSignal } from "../model/audio";
import type { AttemptId, CandidateId } from "../model/ids";
import type { Result } from "../result";

export type AudioFeatureError = { readonly kind: "no_audio" };

export interface AudioFeatureExtractor {
  extract(attemptId: AttemptId): Promise<Result<AudioFeatures, AudioFeatureError>>;
}

export interface LiveCandidateTurn {
  readonly attemptId: AttemptId;
  readonly candidateId: CandidateId;
  readonly seq: number;
  readonly text: string;
}

export interface RecitationSignals {
  /** Fast path during the task (≤ 150 ms budget, docs/03). */
  live(turn: LiveCandidateTurn): Promise<RecitationSignal>;
  /** Full analysis after the task. */
  full(attemptId: AttemptId): Promise<RecitationSignal>;
}
