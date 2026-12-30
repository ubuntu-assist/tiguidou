/*
 * Sessions (docs/10): a random 32-byte token in an httpOnly, Secure, SameSite=Lax cookie, signed with
 * SESSION_SECRET; storage keeps only the token's SHA-256 hash, so a leaked table cannot be replayed as cookies.
 * 30-day sliding expiry; a new token at every sign-in.
 */
import { createHash, createHmac } from "node:crypto";

import type { CandidateId, IdGenerator, SessionId, SessionRepository } from "@tiguidou/domain";

import { constantTimeEqual, randomToken } from "./crypto";

export const SESSION_COOKIE = "tg_session";
export const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 86_400_000;

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  // Browsers accept Secure cookies on http://localhost, so local and e2e runs behave like production.
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_DAYS * 86_400,
} as const;

/** What storage keeps of a token: its SHA-256 (the token is 256 random bits, so no key is needed). */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

export class SessionStore {
  readonly #sessions: SessionRepository;
  readonly #ids: IdGenerator;
  readonly #secret: string;

  constructor(sessions: SessionRepository, ids: IdGenerator, secret: string) {
    this.#sessions = sessions;
    this.#ids = ids;
    this.#secret = secret;
  }

  /** Opens a session and returns the cookie value; `previous` (the cookie sent with the sign-in) is closed. */
  async open(candidateId: CandidateId, now: Date, previous?: string): Promise<string> {
    if (previous !== undefined) await this.close(previous);
    const token = randomToken();
    await this.#sessions.save({
      id: this.#ids.next() as SessionId,
      tokenHash: hashSessionToken(token),
      candidateId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + SESSION_MS),
    });
    return `${token}.${this.#sign(token)}`;
  }

  /** The candidate of a valid cookie, extending the session by 30 days from now (sliding expiry). */
  async read(cookie: string | undefined, now: Date): Promise<CandidateId | null> {
    const token = this.#verify(cookie);
    if (token === null) return null;
    const session = await this.#sessions.findByTokenHash(hashSessionToken(token));
    if (session === null) return null;
    if (now.getTime() >= session.expiresAt.getTime()) {
      await this.#sessions.delete(session.id);
      return null;
    }
    // TODO: extend at most once a day if this write per page view shows up in the database load.
    await this.#sessions.save({ ...session, expiresAt: new Date(now.getTime() + SESSION_MS) });
    return session.candidateId;
  }

  async close(cookie: string): Promise<void> {
    const token = this.#verify(cookie);
    if (token === null) return;
    const session = await this.#sessions.findByTokenHash(hashSessionToken(token));
    if (session !== null) await this.#sessions.delete(session.id);
  }

  #sign(token: string): string {
    return createHmac("sha256", this.#secret).update(token).digest("base64url");
  }

  #verify(cookie: string | undefined): string | null {
    if (cookie === undefined) return null;
    const [token, signature, ...rest] = cookie.split(".");
    if (token === undefined || signature === undefined || rest.length > 0) return null;
    return constantTimeEqual(this.#sign(token), signature) ? token : null;
  }
}
