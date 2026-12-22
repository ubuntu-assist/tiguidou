/*
 * Production adapters of the domain's crypto ports (docs/10). node:crypto only, no dependency.
 */
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

import type { CodeGenerator, SecretHasher } from "@tiguidou/domain";

/** Six digits from the operating system's CSPRNG, leading zeros kept. */
export class SecureCodeGenerator implements CodeGenerator {
  next(): string {
    return String(randomInt(0, 1_000_000)).padStart(6, "0");
  }
}

/** HMAC-SHA256 keyed with OTP_PEPPER, compared in constant time. */
export class HmacSecretHasher implements SecretHasher {
  readonly #key: string;

  constructor(key: string) {
    this.#key = key;
  }

  hash(secret: string): string {
    return createHmac("sha256", this.#key).update(secret).digest("base64url");
  }

  matches(secret: string, hash: string): boolean {
    return constantTimeEqual(this.hash(secret), hash);
  }
}

export function constantTimeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** A 256-bit random token, base64url. */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Opaque key of a client's internet connection for the per-connection limit (docs/10): HMAC of the IP address with
 * a random salt that lives in memory for one UTC day, so yesterday's keys cannot be linked to an address any more.
 */
export class DailySaltedConnectionKeys {
  #day = "";
  #salt = Buffer.alloc(0);

  keyFor(ip: string, now: Date): string {
    const day = now.toISOString().slice(0, 10);
    if (day !== this.#day) {
      this.#day = day;
      this.#salt = randomBytes(32);
    }
    return createHmac("sha256", this.#salt).update(ip).digest("base64url");
  }
}
