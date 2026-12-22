import { World } from "@cucumber/cucumber";

import type { Config, ConfigError } from "@tiguidou/config";
import type {
  AttemptId,
  ContentCheckError,
  Country,
  EvaluationReport,
  EvaluationReportError,
  ExamSpec,
  NclcConversion,
  NclcConversionError,
  NclcTableRow,
  NormalisedPhone,
  PhoneNumberError,
  Result,
  SpecChoiceError,
  StartOralAttemptOutcome,
  VoiceConsentDeclined,
} from "@tiguidou/domain";
import type { ExamSpecCatalog, LoadResult } from "@tiguidou/exam-specs";

import { FakeClock, FakeIdGenerator } from "./fakes/clock";
import { InMemoryConsentRepository, InMemoryEvaluationRepository } from "./fakes/repositories";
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
}
