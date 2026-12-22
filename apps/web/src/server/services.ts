/*
 * Composition root of the web app. Local and test installations run on in-memory adapters and a fake sender
 * (docs/04: acceptance and e2e tests run against fakes). Staging and production have no persistence or
 * SMS/WhatsApp provider yet: they refuse to build the services rather than run on fakes.
 */
import { type Config, describeConfigError, loadConfig } from "@tiguidou/config";
import type { Clock, IdGenerator } from "@tiguidou/domain";
import {
  FakeOtpSender,
  InMemoryCandidateRepository,
  InMemoryOtpChallengeRepository,
  InMemoryOtpRequestLog,
} from "@tiguidou/test-support/fakes";
import { randomUUID } from "node:crypto";

import { DailySaltedConnectionKeys, HmacSecretHasher, SecureCodeGenerator } from "./crypto";
import { SessionStore } from "./sessions";

export interface Services {
  readonly config: Config;
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly codes: SecureCodeGenerator;
  readonly hasher: HmacSecretHasher;
  readonly challenges: InMemoryOtpChallengeRepository;
  readonly requests: InMemoryOtpRequestLog;
  readonly candidates: InMemoryCandidateRepository;
  readonly otp: FakeOtpSender;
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

/** One set of services per server process (kept across hot reloads in development). */
export function services(): Services {
  holder.__tiguidouServices ??= build(config());
  return holder.__tiguidouServices;
}

function build(current: Config): Services {
  if (current.appEnv !== "local" && current.appEnv !== "test") {
    throw new Error(`No production adapters yet: sign-in is not available in ${current.appEnv}.`);
  }
  return {
    config: current,
    clock: { now: () => new Date() },
    ids: { next: () => randomUUID() },
    codes: new SecureCodeGenerator(),
    hasher: new HmacSecretHasher(current.secrets.otpPepper),
    challenges: new InMemoryOtpChallengeRepository(),
    requests: new InMemoryOtpRequestLog(),
    candidates: new InMemoryCandidateRepository(),
    otp: new FakeOtpSender(),
    sessions: new SessionStore(current.secrets.sessionSecret),
    connections: new DailySaltedConnectionKeys(),
  };
}
