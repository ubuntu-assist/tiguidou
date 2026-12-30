/*
 * Composition root of the web app. Local and test installations run on in-memory repositories and a fake sender
 * (docs/04: acceptance and e2e tests run against fakes). Staging and production run on Postgres (one pool per
 * process, TLS); they have no SMS/WhatsApp provider yet, so sending a code fails there.
 */
import { type Config, describeConfigError, loadConfig } from "@tiguidou/config";
import { openDatabase, drizzleRepositories } from "@tiguidou/db";
import type {
  CandidateRepository,
  Clock,
  IdGenerator,
  OtpChallengeRepository,
  OtpRequestLog,
  OtpSender,
  SessionRepository,
} from "@tiguidou/domain";
import {
  FakeOtpSender,
  InMemoryCandidateRepository,
  InMemoryOtpChallengeRepository,
  InMemoryOtpRequestLog,
  InMemorySessionRepository,
} from "@tiguidou/test-support/fakes";
import { randomUUID } from "node:crypto";

import { DailySaltedConnectionKeys, HmacSecretHasher, SecureCodeGenerator } from "./crypto";
import { SessionStore } from "./sessions";
import { UnconfiguredOtpSender } from "./unconfigured-otp-sender";

export interface Services {
  readonly config: Config;
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly codes: SecureCodeGenerator;
  readonly hasher: HmacSecretHasher;
  readonly challenges: OtpChallengeRepository;
  readonly requests: OtpRequestLog;
  readonly candidates: CandidateRepository;
  readonly sessionRecords: SessionRepository;
  readonly otp: OtpSender;
  /** The fake sender behind `otp`, read by the test-only endpoint; null in staging and production. */
  readonly testOtp: FakeOtpSender | null;
  readonly sessions: SessionStore;
  readonly connections: DailySaltedConnectionKeys;
}

/** The configuration, checked once; an invalid one stops the server (src/instrumentation.ts). */
export function config(): Config {
  const result = loadConfig(process.env);
  if (!result.ok) throw new Error(`Configuration invalide : ${describeConfigError(result.error)}`);
  return result.value;
}

const holder = globalThis as typeof globalThis & { __tiguidouServices?: Services };

/** One set of services, and so one database pool, per server process (kept across hot reloads in development). */
export function services(): Services {
  holder.__tiguidouServices ??= buildServices(config());
  return holder.__tiguidouServices;
}

type Storage = Pick<Services, "challenges" | "requests" | "candidates" | "sessionRecords">;

export function buildServices(current: Config): Services {
  const deployed = current.appEnv === "staging" || current.appEnv === "production";
  const testOtp = deployed ? null : new FakeOtpSender();
  const storage = deployed ? postgresStorage(current) : inMemoryStorage();
  const ids: IdGenerator = { next: () => randomUUID() };
  return {
    config: current,
    clock: { now: () => new Date() },
    ids,
    codes: new SecureCodeGenerator(),
    hasher: new HmacSecretHasher(current.secrets.otpPepper),
    ...storage,
    otp: testOtp ?? new UnconfiguredOtpSender(),
    testOtp,
    sessions: new SessionStore(storage.sessionRecords, ids, current.secrets.sessionSecret),
    connections: new DailySaltedConnectionKeys(),
  };
}

function inMemoryStorage(): Storage {
  return {
    challenges: new InMemoryOtpChallengeRepository(),
    requests: new InMemoryOtpRequestLog(),
    candidates: new InMemoryCandidateRepository(),
    sessionRecords: new InMemorySessionRepository(),
  };
}

function postgresStorage(current: Config): Storage {
  const { url } = current.database;
  // loadConfig already refused staging and production without DATABASE_URL.
  if (url === null) throw new Error("Configuration invalide : secret manquant : DATABASE_URL");
  const repositories = drizzleRepositories(openDatabase({ ...current.database, url }).db);
  return {
    challenges: repositories.challenges,
    requests: repositories.requests,
    candidates: repositories.candidates,
    sessionRecords: repositories.sessions,
  };
}
