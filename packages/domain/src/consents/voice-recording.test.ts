import { describe, expect, it } from "vitest";

import { checkCandidateText } from "../content/check";
import { VOICE_RECORDING_CONSENT } from "./voice-recording";

describe("VOICE_RECORDING_CONSENT", () => {
  it("states the retention it records", () => {
    expect(VOICE_RECORDING_CONSENT.text).toContain(
      `conservé ${String(VOICE_RECORDING_CONSENT.retention.days)} jours`,
    );
  });

  it("passes the content check", () => {
    for (const text of [
      VOICE_RECORDING_CONSENT.text,
      VOICE_RECORDING_CONSENT.accept,
      VOICE_RECORDING_CONSENT.decline,
    ]) {
      expect(checkCandidateText(text, { immigrationAdvicePhrases: [] }).ok).toBe(true);
    }
  });
});
