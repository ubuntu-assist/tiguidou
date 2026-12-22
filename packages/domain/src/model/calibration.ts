import type { Criterion } from "./criteria";

/** A point of the one-dimensional isotonic mapping weighted mean of bands → raw score (docs/07). */
export interface CalibrationPoint {
  readonly weightedMean: number;
  readonly rawScore: number;
}

/** Versioned JSON fitted by audio-ml (or written by an FLE expert while provisional) and applied by the domain. */
export interface CalibrationMapping {
  readonly promptId: string;
  readonly modelId: string;
  readonly version: number;
  readonly provisional: boolean;
  readonly weights: Readonly<Partial<Record<Criterion, number>>>;
  readonly points: readonly CalibrationPoint[];
}
