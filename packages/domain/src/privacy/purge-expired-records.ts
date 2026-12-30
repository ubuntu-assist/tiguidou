/*
 * Storage minimisation (docs/10 § Retention): records that no longer serve their purpose are deleted, not kept
 * "just in case". Called on each code request for now; an Inngest schedule takes over later (docs/03).
 */
import { OTP_REQUEST_WINDOW_MS } from "../auth/sign-in-code";
import type { Clock } from "../ports/clock";
import type { OtpChallengeRepository, OtpRequestLog } from "../ports/otp";
import type { SessionRepository } from "../ports/repositories";
import { ok, type Result } from "../result";

export interface PurgeExpiredRecordsDeps {
  readonly clock: Clock;
  readonly challenges: Pick<OtpChallengeRepository, "deleteSettled">;
  readonly requests: Pick<OtpRequestLog, "deleteUpTo">;
  readonly sessions: Pick<SessionRepository, "deleteExpired">;
}

export interface PurgedRecords {
  /** Codes past their expiry whose phone is not locked any more. */
  readonly challenges: number;
  /** Code requests (with their connection hash) older than the counting window. */
  readonly requests: number;
  readonly sessions: number;
}

export const purgeExpiredRecords =
  (deps: PurgeExpiredRecordsDeps) => async (): Promise<Result<PurgedRecords, never>> => {
    const now = deps.clock.now();
    const challenges = await deps.challenges.deleteSettled(now);
    const requests = await deps.requests.deleteUpTo(new Date(now.getTime() - OTP_REQUEST_WINDOW_MS));
    const sessions = await deps.sessions.deleteExpired(now);
    return ok({ challenges, requests, sessions });
  };
