import { describe, expect, it } from "vitest";

import { declineVoiceConsent } from "./decline-voice-consent";

describe("declineVoiceConsent", () => {
  it("does not start the task and offers the written and comprehension exercises", () => {
    expect(declineVoiceConsent()).toEqual({ kind: "declined", alternatives: ["EE", "CE", "CO"] });
  });
});
