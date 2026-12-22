/*
 * Sessions (docs/10): a random token in an httpOnly, Secure, SameSite=Lax cookie, signed with SESSION_SECRET,
 * pointing to a server-side session; 30-day sliding expiry; a new token at every sign-in.
 */
import { createHmac } from "node:crypto";

import type { CandidateId } from "@tiguidou/domain";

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

interface StoredSession {
  readonly candidateId: CandidateId;
  expiresAt: number;
}

/** In memory until the database lands (docs/03 § sessions); one instance per server process. */
export class SessionStore {
  readonly #sessions = new Map<string, StoredSession>();
  readonly #secret: string;

  constructor(secret: string) {
    this.#secret = secret;
  }

  /** Opens a session and returns the cookie value; `previous` (the cookie sent with the sign-in) is closed. */
  open(candidateId: CandidateId, now: Date, previous?: string): string {
    if (previous !== undefined) this.close(previous);
    const token = randomToken();
    this.#sessions.set(token, { candidateId, expiresAt: now.getTime() + SESSION_MS });
    return `${token}.${this.#sign(token)}`;
  }

  /** The candidate of a valid cookie, extending the session by 30 days from now (sliding expiry). */
  read(cookie: string | undefined, now: Date): CandidateId | null {
    const token = this.#verify(cookie);
    if (token === null) return null;
    const session = this.#sessions.get(token);
    if (session === undefined) return null;
    if (now.getTime() >= session.expiresAt) {
      this.#sessions.delete(token);
      return null;
    }
    session.expiresAt = now.getTime() + SESSION_MS;
    return session.candidateId;
  }

  close(cookie: string): void {
    const token = this.#verify(cookie);
    if (token !== null) this.#sessions.delete(token);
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
