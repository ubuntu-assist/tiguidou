import { describe, expect, it } from "vitest";

import * as testSupport from "./index";

describe("@tiguidou/test-support", () => {
  it("exposes a fake for every domain port, the builders and the World", () => {
    for (const name of [
      "FakeClock",
      "FakeIdGenerator",
      "InMemoryCandidateRepository",
      "InMemoryAttemptRepository",
      "InMemoryEvaluationRepository",
      "InMemoryEntitlementRepository",
      "InMemoryPaymentRepository",
      "FakeExamSpecProvider",
      "FakeExaminerModel",
      "FakeGrader",
      "FakeAudioFeatureExtractor",
      "FakeRecitationSignals",
      "FakeCalibrationProvider",
      "FakeVoiceRooms",
      "FakeSpeechToText",
      "FakeTextToSpeech",
      "FakePaymentProvider",
      "FakeOtpSender",
      "FakeShareCardRenderer",
      "FakeWorkflowEvents",
      "aCandidate",
      "criteriaRatings",
      "TiguidouWorld",
    ]) {
      expect(testSupport, name).toHaveProperty(name);
    }
  });
});
