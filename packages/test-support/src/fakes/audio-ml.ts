import type {
  AttemptId,
  AudioFeatureError,
  AudioFeatureExtractor,
  AudioFeatures,
  LiveCandidateTurn,
  RecitationSignal,
  RecitationSignals,
  Result,
} from "@tiguidou/domain";
import { err, ok } from "@tiguidou/domain";

const TYPICAL_FEATURES: AudioFeatures = {
  speechRate: 4,
  articulationRate: 4.6,
  pauseRatio: 0.15,
  longPauseCount: 0,
  fillersPerMin: 2,
  sttConfidenceMean: 0.9,
  quality: "ok",
  extractorVersion: "fake",
};

/**
 * Typical measures unless the test scripts others.
 *
 *   audio.willMeasure({ speechRate: 2.8, quality: "low" });
 *   audio.willFindNoAudio();
 */
export class FakeAudioFeatureExtractor implements AudioFeatureExtractor {
  readonly requested: AttemptId[] = [];
  #reply: Result<AudioFeatures, AudioFeatureError> = ok(TYPICAL_FEATURES);

  willMeasure(features: Partial<AudioFeatures>): this {
    this.#reply = ok({ ...TYPICAL_FEATURES, ...features });
    return this;
  }

  willFindNoAudio(): this {
    this.#reply = err({ kind: "no_audio" });
    return this;
  }

  extract(attemptId: AttemptId): Promise<Result<AudioFeatures, AudioFeatureError>> {
    this.requested.push(attemptId);
    return Promise.resolve(this.#reply);
  }
}

export const recitationSignal = (score: number, explanations: readonly string[] = []): RecitationSignal => ({
  score,
  templateSimilarity: null,
  adaptationGap: null,
  crossAttemptRepetition: null,
  offPromptGenericity: null,
  explanations,
});

/**
 * Live scores are used in order, then the last one repeats; the default is 0 (spontaneous).
 *
 *   recitation.willScoreLive(0.2, 0.85);   // second candidate turn sounds recited
 *   recitation.willScoreFull(0.8, ["Réponse proche d'un modèle connu"]);
 */
export class FakeRecitationSignals implements RecitationSignals {
  readonly liveTurns: LiveCandidateTurn[] = [];
  readonly #liveScores: number[] = [];
  #lastLive = 0;
  #full: RecitationSignal = recitationSignal(0);

  willScoreLive(...scores: number[]): this {
    this.#liveScores.push(...scores);
    return this;
  }

  willScoreFull(score: number, explanations: readonly string[] = []): this {
    this.#full = recitationSignal(score, explanations);
    return this;
  }

  live(turn: LiveCandidateTurn): Promise<RecitationSignal> {
    this.liveTurns.push(turn);
    this.#lastLive = this.#liveScores.shift() ?? this.#lastLive;
    return Promise.resolve(recitationSignal(this.#lastLive));
  }

  full(): Promise<RecitationSignal> {
    return Promise.resolve(this.#full);
  }
}
