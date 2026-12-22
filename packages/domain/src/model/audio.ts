/** Measured by audio-ml after a task, never guessed by the LLM (docs/05). */
export interface AudioFeatures {
  readonly speechRate: number;
  readonly articulationRate: number;
  readonly pauseRatio: number;
  readonly longPauseCount: number;
  readonly fillersPerMin: number;
  readonly sttConfidenceMean: number;
  /** "low" when the recording is too noisy for reliable measures (« qualité audio faible »). */
  readonly quality: "ok" | "low";
  readonly extractorVersion: string;
}

/** Recitation signals combined into a 0–1 score, with explanations (docs/05 § Anti-recitation). */
export interface RecitationSignal {
  readonly score: number;
  readonly templateSimilarity: number | null;
  readonly adaptationGap: number | null;
  readonly crossAttemptRepetition: number | null;
  readonly offPromptGenericity: number | null;
  readonly explanations: readonly string[];
}
