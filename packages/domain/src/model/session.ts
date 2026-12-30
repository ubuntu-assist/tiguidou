import type { CandidateId, SessionId } from "./ids";

/**
 * A signed-in browser (docs/10 § Sessions). The token lives only in the candidate's cookie: storage keeps its SHA-256
 * hash, so a leaked table cannot be replayed as cookies.
 */
export interface Session {
  readonly id: SessionId;
  readonly tokenHash: string;
  readonly candidateId: CandidateId;
  readonly createdAt: Date;
  /** Valid strictly before this instant; extended at each use (sliding expiry). */
  readonly expiresAt: Date;
}
