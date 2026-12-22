/*
 * Builders for domain values with neutral defaults: a test states only what matters to it.
 *   aCandidate({ country: "CI" }), criteriaRatings({ grammar: 2, interaction: null })
 * Ids and phone numbers are branded in the domain; these helpers are the only place tests cast them.
 */
import type {
  Attempt,
  AttemptId,
  Band,
  CalibrationMapping,
  Candidate,
  CandidateId,
  CriteriaRatings,
  Criterion,
  CriterionRating,
  Entitlement,
  EntitlementId,
  Evaluation,
  EvaluationId,
  ExamSpec,
  Payment,
  PaymentId,
  PhoneE164,
} from "@tiguidou/domain";

import { DEFAULT_SCENARIO_INSTANT } from "./fakes/clock";

export const phoneE164 = (value: string): PhoneE164 => {
  if (!/^\+[1-9]\d{7,14}$/.test(value)) throw new Error(`Not an E.164 phone number: "${value}"`);
  return value as PhoneE164;
};
export const candidateId = (value: string): CandidateId => value as CandidateId;
export const attemptId = (value: string): AttemptId => value as AttemptId;
export const evaluationId = (value: string): EvaluationId => value as EvaluationId;
export const paymentId = (value: string): PaymentId => value as PaymentId;
export const entitlementId = (value: string): EntitlementId => value as EntitlementId;

const scenarioStart = (): Date => new Date(DEFAULT_SCENARIO_INSTANT);

export const aCandidate = (overrides: Partial<Candidate> = {}): Candidate => ({
  id: candidateId("candidate-1"),
  phone: phoneE164("+237670000001"),
  country: "CM",
  displayName: "Aïcha",
  targetExam: "TCF_CANADA",
  targetNclc: 9,
  createdAt: scenarioStart(),
  ...overrides,
});

export const anAttempt = (overrides: Partial<Attempt> = {}): Attempt => ({
  id: attemptId("attempt-1"),
  candidateId: candidateId("candidate-1"),
  exam: "TCF_CANADA",
  skill: "EO",
  taskCode: "TCF_EO_T2",
  mode: "practice",
  status: "in_progress",
  specVersion: "test",
  startedAt: scenarioStart(),
  endedAt: null,
  pausedMs: 0,
  ...overrides,
});

export const aPayment = (overrides: Partial<Payment> = {}): Payment => ({
  id: paymentId("payment-1"),
  candidateId: candidateId("candidate-1"),
  product: "PASS_7J",
  amount: { amount: 2500, currency: "XAF" },
  status: "PENDING",
  idempotencyKey: "idem-1",
  providerRef: null,
  createdAt: scenarioStart(),
  confirmedAt: null,
  ...overrides,
});

export const anEntitlement = (overrides: Partial<Entitlement> = {}): Entitlement => ({
  id: entitlementId("entitlement-1"),
  candidateId: candidateId("candidate-1"),
  product: "PASS_7J",
  paymentId: paymentId("payment-1"),
  validFrom: scenarioStart(),
  validTo: new Date(scenarioStart().getTime() + 7 * 86_400_000),
  ...overrides,
});

export const anEvaluation = (overrides: Partial<Evaluation> = {}): Evaluation => ({
  id: evaluationId("evaluation-1"),
  attemptId: attemptId("attempt-1"),
  exam: "TCF_CANADA",
  skill: "EO",
  taskCode: "TCF_EO_T2",
  criteria: criteriaRatings({}).criteria,
  rawScore: 12,
  nclc: 8,
  nclcRange: { min: 8, max: 9 },
  confidence: "indicative",
  recitationScore: null,
  modelId: "test-grader-model",
  promptVersion: 1,
  calibrationVersion: 0,
  calibrationProvisional: true,
  specVersion: "test",
  createdAt: scenarioStart(),
  ...overrides,
});

const ORAL_T2_CRITERIA: readonly Criterion[] = [
  "task_achievement",
  "coherence",
  "lexicon",
  "grammar",
  "interaction",
  "fluency_intelligibility",
  "spontaneity",
];

/**
 * One grader sample. Every TCF EO tâche 2 criterion gets band 3 unless given; `null` marks a criterion that does
 * not apply; pass `only` to rate another set of criteria (e.g. the 5 writing criteria).
 */
export const criteriaRatings = (
  bands: Partial<Record<Criterion, Band | null>>,
  options: { only?: readonly Criterion[]; promptId?: string; promptVersion?: number; modelId?: string } = {},
): CriteriaRatings => {
  const names = options.only ?? ORAL_T2_CRITERIA;
  const criteria: { [K in Criterion]?: CriterionRating | null } = {};
  for (const name of names) {
    const band = name in bands ? bands[name] : 3;
    criteria[name] =
      band === null || band === undefined
        ? null
        : { band, evidence: [`« extrait pour ${name} »`], why: "test", insufficientEvidence: false };
  }
  return {
    promptId: options.promptId ?? "grader.oral",
    promptVersion: options.promptVersion ?? 1,
    modelId: options.modelId ?? "test-grader-model",
    criteria,
  };
};

/** A test spec with neutral values: scenarios never use the real exam timings or NCLC tables (docs/02). */
export const anExamSpec = (overrides: Partial<ExamSpec> = {}): ExamSpec => ({
  exam: "TCF_CANADA",
  version: "test",
  source: "test spec",
  effectiveFrom: "2026-01-15",
  verifiedOn: "2027-01-15",
  tasks: [{ code: "TCF_EO_T2", skill: "EO", preparationSeconds: 60, durationSeconds: 180 }],
  skills: {},
  ...overrides,
});

export const aCalibrationMapping = (overrides: Partial<CalibrationMapping> = {}): CalibrationMapping => ({
  promptId: "grader.oral",
  modelId: "test-grader-model",
  version: 0,
  provisional: true,
  weights: {},
  points: [
    { weightedMean: 0, rawScore: 0 },
    { weightedMean: 5, rawScore: 20 },
  ],
  ...overrides,
});

/**
 * A spec document as parsed from a YAML file (snake_case keys, docs/02), verified, with a neutral EO test table
 * that passes every table check. Scenarios override only what they state.
 */
export const aSpecDocument = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  exam: "TCF_CANADA",
  version: "test",
  effective_from: "2026-01-15",
  source: "test spec",
  verified_on: "2026-02-01",
  skills: {
    EO: {
      score_max: 20,
      nclc: [
        { nclc: 10, min: 16, max: 20 },
        { nclc: 9, min: 14, max: 15 },
        { nclc: 8, min: 12, max: 13 },
        { nclc: 7, min: 10, max: 11 },
      ],
    },
  },
  ...overrides,
});
