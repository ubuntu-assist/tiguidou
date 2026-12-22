import type {
  CodeGenerator,
  OtpChallenge,
  OtpChallengeId,
  OtpChallengeRepository,
  OtpRequest,
  OtpRequestLog,
  PhoneE164,
  SecretHasher,
} from "@tiguidou/domain";

/**
 * Predictable codes: "100001", "100002"… or the ones the test scripts first. Never "000000", which steps use as a
 * wrong code.
 *
 *   codes.willReturn("482913");
 */
export class FakeCodeGenerator implements CodeGenerator {
  readonly #scripted: string[] = [];
  #counter = 100000;

  willReturn(...codes: string[]): this {
    this.#scripted.push(...codes);
    return this;
  }

  next(): string {
    return this.#scripted.shift() ?? String((this.#counter += 1));
  }
}

/** A readable stand-in for HMAC-SHA256: the real adapter is keyed with OTP_PEPPER (docs/10). */
export class FakeSecretHasher implements SecretHasher {
  hash(secret: string): string {
    return `fake-hmac(${secret})`;
  }

  matches(secret: string, hash: string): boolean {
    return hash === this.hash(secret);
  }
}

export class InMemoryOtpChallengeRepository implements OtpChallengeRepository {
  readonly #rows = new Map<OtpChallengeId, OtpChallenge>();

  findLatest(phone: PhoneE164): Promise<OtpChallenge | null> {
    const latest = [...this.#rows.values()]
      .filter((row) => row.phone === phone)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .at(-1);
    return Promise.resolve(latest === undefined ? null : structuredClone(latest));
  }

  findById(id: OtpChallengeId): Promise<OtpChallenge | null> {
    const row = this.#rows.get(id);
    return Promise.resolve(row === undefined ? null : structuredClone(row));
  }

  findByCodeHash(phone: PhoneE164, codeHash: string): Promise<OtpChallenge | null> {
    const row = [...this.#rows.values()].find((r) => r.phone === phone && r.codeHash === codeHash);
    return Promise.resolve(row === undefined ? null : structuredClone(row));
  }

  save(challenge: OtpChallenge): Promise<void> {
    this.#rows.set(challenge.id, structuredClone(challenge));
    return Promise.resolve();
  }
}

export class InMemoryOtpRequestLog implements OtpRequestLog {
  readonly #rows: OtpRequest[] = [];

  record(request: OtpRequest): Promise<void> {
    this.#rows.push(structuredClone(request));
    return Promise.resolve();
  }

  listSince(
    filter: { readonly phone: PhoneE164 } | { readonly connection: string },
    since: Date,
  ): Promise<readonly OtpRequest[]> {
    const rows = this.#rows
      .filter((row) => row.at > since)
      .filter((row) =>
        "phone" in filter ? row.phone === filter.phone : row.connection === filter.connection,
      )
      .sort((a, b) => a.at.getTime() - b.at.getTime());
    return Promise.resolve(structuredClone(rows));
  }
}
