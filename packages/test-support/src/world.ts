import { World } from "@cucumber/cucumber";

import { type Config, type ConfigError, loadConfig } from "@tiguidou/config";
import type {
  AttemptId,
  CodeSent,
  ContentCheckError,
  Country,
  EvaluationReport,
  EvaluationReportError,
  ExamSpec,
  NclcConversion,
  NclcConversionError,
  NclcTableRow,
  NormalisedPhone,
  OtpPolicy,
  PhoneNumberError,
  RequestCodeError,
  Result,
  SignedIn,
  SpecChoiceError,
  StartOralAttemptOutcome,
  VerifyCodeError,
  VoiceConsentDeclined,
} from "@tiguidou/domain";
import type { ExamSpecCatalog, LoadResult } from "@tiguidou/exam-specs";

import { FakeClock, FakeIdGenerator } from "./fakes/clock";
import { FakeOtpSender } from "./fakes/messaging";
import {
  FakeCodeGenerator,
  FakeSecretHasher,
  InMemoryOtpChallengeRepository,
  InMemoryOtpRequestLog,
} from "./fakes/otp";
import {
  InMemoryCandidateRepository,
  InMemoryConsentRepository,
  InMemoryEvaluationRepository,
} from "./fakes/repositories";
import { FakeVoiceRooms } from "./fakes/voice";

/**
 * Shared state of one scenario (docs/04 § Step definitions): the clock, and later the fakes, repositories,
 * current candidate and last result, added when the first scenario needs them.
 */
export class TiguidouWorld extends World {
  readonly clock = new FakeClock();
  /** Country of the candidate the scenario is about; sets the currency of {montant}. */
  candidateCountry: Country | undefined;
  /** APP_ENV as the scenario set it (« l'environnement "…" »); undefined when no step set it. */
  appEnvSetting: string | undefined;
  /** Outcome of the last « le système démarre ». */
  startup: Result<Config, ConfigError> | undefined;
  /** Spec documents as they would be parsed from the YAML files, in the order the scenario gave them. */
  readonly specDocuments: Record<string, unknown>[] = [];
  /** Outcome of the last « le système charge les spécifications d'examen ». */
  specLoad: LoadResult<ExamSpecCatalog> | undefined;
  /** Warnings the system logged. */
  readonly warnings: string[] = [];
  /** The NCLC table a scenario gives directly (« la table NCLC de test suivante… »). */
  nclcTable: readonly NclcTableRow[] | undefined;
  /** Outcome of the last raw score conversion. */
  conversion: Result<NclcConversion, NclcConversionError> | undefined;
  /** Spec version chosen for the last attempt started (« une passation … commence le … »). */
  specChoice: Result<ExamSpec, SpecChoiceError> | undefined;
  readonly evaluations = new InMemoryEvaluationRepository();
  /** The attempt whose evaluation the scenario is about. */
  evaluatedAttemptId: AttemptId | undefined;
  /** The last report generated or consulted. */
  report: Result<EvaluationReport, EvaluationReportError> | undefined;
  /** Outcome of the last content check. */
  contentCheck: Result<void, ContentCheckError> | undefined;
  readonly ids = new FakeIdGenerator();
  readonly consents = new InMemoryConsentRepository();
  readonly voiceRooms = new FakeVoiceRooms(this.clock);
  /** Outcome of the last attempt to start an oral task. */
  oralStart: StartOralAttemptOutcome | undefined;
  /** Set when the candidate declined the voice consent. */
  consentDeclined: VoiceConsentDeclined | undefined;
  /** People of the scenario and the number they type, as « Aïcha a le numéro "…" au Cameroun » set them. */
  readonly people = new Map<string, { readonly raw: string; readonly country: Country }>();
  /** Outcome of the last number entered. */
  phoneEntry: Result<NormalisedPhone, PhoneNumberError> | undefined;
  /** The person « elle » / « il » refers to: the last one a step named. */
  currentPerson: string | undefined;
  /** Settings the scenario states in a Contexte (« un code de connexion expire après 5 minutes »), as env vars. */
  readonly settings: Record<string, string> = {};
  readonly codes = new FakeCodeGenerator();
  readonly hasher = new FakeSecretHasher();
  readonly otpChallenges = new InMemoryOtpChallengeRepository();
  readonly otpRequests = new InMemoryOtpRequestLog();
  readonly otp = new FakeOtpSender();
  readonly candidates = new InMemoryCandidateRepository();
  /** Outcome of the last code request, and how many messages had been sent before it. */
  codeRequest: Result<CodeSent, RequestCodeError> | undefined;
  sentBeforeCodeRequest = 0;
  /** Outcome of the last code entered. */
  signIn: Result<SignedIn, VerifyCodeError> | undefined;
  /** What the candidate was last told after a refusal. */
  authMessage: string | undefined;

  /** OTP thresholds as the system would load them at startup with the scenario's settings. */
  otpPolicy(): OtpPolicy {
    const config = loadConfig({ APP_ENV: "test", ...this.settings });
    if (!config.ok) throw new Error(`Invalid scenario settings: ${JSON.stringify(config.error)}`);
    return config.value.otp;
  }
}
