import type { OtpChannel } from "../ports/otp-sender";
import type { OtpChallengeId } from "./ids";
import type { PhoneE164 } from "./phone";

/** OTP thresholds (docs/03 § Configuration, docs/10), read by packages/config. */
export interface OtpPolicy {
  readonly expiryMinutes: number;
  readonly maxAttempts: number;
  readonly lockoutMinutes: number;
  readonly maxPerPhonePerHour: number;
  readonly maxPerConnectionPerHour: number;
}

/**
 * One code sent to a phone. Only the latest challenge of a phone counts: a new one replaces it. The code itself is
 * never stored, only its keyed hash (docs/10).
 */
export interface OtpChallenge {
  readonly id: OtpChallengeId;
  readonly phone: PhoneE164;
  readonly codeHash: string;
  readonly channel: OtpChannel;
  readonly createdAt: Date;
  /** Valid strictly before this instant. */
  readonly expiresAt: Date;
  readonly wrongAttempts: number;
  readonly status: "active" | "consumed" | "replaced" | "invalidated";
  /** Set when too many wrong codes invalidated it: no new code for this phone before this instant. */
  readonly lockedUntil: Date | null;
}

/**
 * A code request that was accepted (refused requests are not counted). `connection` is an opaque key for the
 * client's internet connection: the web layer passes a salted hash of the IP address, never the address (docs/10).
 */
export interface OtpRequest {
  readonly phone: PhoneE164;
  readonly connection: string;
  readonly channel: OtpChannel;
  readonly at: Date;
}
