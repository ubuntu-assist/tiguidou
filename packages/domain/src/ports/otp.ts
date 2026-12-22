import type { OtpChallengeId } from "../model/ids";
import type { OtpChallenge, OtpRequest } from "../model/otp";
import type { PhoneE164 } from "../model/phone";

/** Six-digit codes from a cryptographically secure random source. */
export interface CodeGenerator {
  next(): string;
}

/**
 * Keyed hash for short secrets such as codes: HMAC-SHA256 with a server-side secret (docs/10), compared in
 * constant time. Plain SHA would let a leaked table be brute-forced over the 10^6 codes.
 */
export interface SecretHasher {
  hash(secret: string): string;
  matches(secret: string, hash: string): boolean;
}

export interface OtpChallengeRepository {
  /** The most recent challenge of this phone, whatever its status. */
  findLatest(phone: PhoneE164): Promise<OtpChallenge | null>;
  /** Inserts or replaces by id. */
  save(challenge: OtpChallenge): Promise<void>;
  findById(id: OtpChallengeId): Promise<OtpChallenge | null>;
  /** A challenge of this phone whose code has this keyed hash (to tell a used or replaced code from a guess). */
  findByCodeHash(phone: PhoneE164, codeHash: string): Promise<OtpChallenge | null>;
}

export interface OtpRequestLog {
  record(request: OtpRequest): Promise<void>;
  /** Accepted requests strictly after `since`, oldest first, for a phone or for a connection. */
  listSince(
    filter: { readonly phone: PhoneE164 } | { readonly connection: string },
    since: Date,
  ): Promise<readonly OtpRequest[]>;
}
