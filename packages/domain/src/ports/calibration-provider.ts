import type { CalibrationMapping } from "../model/calibration";
import type { Result } from "../result";

export type CalibrationError = {
  readonly kind: "not_found";
  readonly promptId: string;
  readonly modelId: string;
};

export interface CalibrationProvider {
  /** The current mapping for this grader prompt and model (docs/07). */
  mapping(promptId: string, modelId: string): Promise<Result<CalibrationMapping, CalibrationError>>;
}
