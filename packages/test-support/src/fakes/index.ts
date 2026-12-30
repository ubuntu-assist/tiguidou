export { FakeExaminerModel, FakeGrader } from "./ai";
export { FakeAudioFeatureExtractor, FakeRecitationSignals, recitationSignal } from "./audio-ml";
export { DEFAULT_SCENARIO_INSTANT, FakeClock, FakeIdGenerator } from "./clock";
export { FakeCalibrationProvider, FakeExamSpecProvider } from "./exam-and-calibration";
export { FakeOtpSender, FakeShareCardRenderer, FakeWorkflowEvents } from "./messaging";
export {
  FakeCodeGenerator,
  FakeSecretHasher,
  InMemoryOtpChallengeRepository,
  InMemoryOtpRequestLog,
} from "./otp";
export { FakePaymentProvider } from "./payments";
export {
  InMemoryAttemptRepository,
  InMemoryCandidateRepository,
  InMemoryConsentRepository,
  InMemoryEntitlementRepository,
  InMemoryEvaluationRepository,
  InMemoryPaymentRepository,
  InMemorySessionRepository,
} from "./repositories";
export { FakeSpeechToText, FakeTextToSpeech, FakeVoiceRooms } from "./voice";
