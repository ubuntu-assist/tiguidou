/*
 * Postgres schema (docs/03 § Data model). Migrations are generated from this file by drizzle-kit
 * (`pnpm --filter @tiguidou/db db:generate`) and are forward-only: a committed migration is never edited (CI checks
 * that the schema and the migrations agree, and that committed migrations stay untouched).
 *
 * Ids come from the domain IdGenerator; every instant is a timestamptz (stored in UTC).
 */
import type {
  CandidateId,
  ConsentKind,
  Country,
  NclcLevel,
  OtpChallenge,
  OtpChallengeId,
  OtpChannel,
  PhoneE164,
  SessionId,
  TargetExam,
} from "@tiguidou/domain";
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Every value of a union type, checked by the compiler in both directions. */
const allOf =
  <T extends string>() =>
  <const V extends readonly T[]>(values: V & ([T] extends [V[number]] ? unknown : never)) =>
    values;

const COUNTRIES = allOf<Country>()(["CM", "CI"]);
const TARGET_EXAMS = allOf<TargetExam>()(["TCF_CANADA", "TEF_CANADA"]);
const CONSENT_KINDS = allOf<ConsentKind>()(["voice_recording", "calibration_use", "marketing"]);
const OTP_CHANNELS = allOf<OtpChannel>()(["sms", "whatsapp"]);
const OTP_STATUSES = allOf<OtpChallenge["status"]>()(["active", "consumed", "replaced", "invalidated"]);

const oneOf = (column: string, values: readonly string[]) =>
  sql.raw(`${column} in (${values.map((v) => `'${v}'`).join(", ")})`);

const instant = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const candidates = pgTable(
  "candidates",
  {
    id: text("id").$type<CandidateId>().primaryKey(),
    phone: text("phone_e164").$type<PhoneE164>().notNull(),
    country: text("country").$type<Country>().notNull(),
    // Null until onboarding, which is required before the diagnostic.
    displayName: text("display_name"),
    targetExam: text("target_exam").$type<TargetExam>(),
    targetNclc: smallint("target_nclc").$type<NclcLevel>(),
    createdAt: instant("created_at").notNull(),
  },
  (t) => [
    uniqueIndex("candidates_phone_e164_key").on(t.phone),
    check("candidates_country_check", oneOf("country", COUNTRIES)),
    check("candidates_target_exam_check", oneOf("target_exam", TARGET_EXAMS)),
    check("candidates_target_nclc_check", sql`target_nclc between 1 and 12`),
  ],
);

export const consents = pgTable(
  "consents",
  {
    candidateId: text("candidate_id")
      .$type<CandidateId>()
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    kind: text("kind").$type<ConsentKind>().notNull(),
    textVersion: text("text_version").notNull(),
    grantedAt: instant("granted_at").notNull(),
    revokedAt: instant("revoked_at"),
  },
  (t) => [
    primaryKey({ columns: [t.candidateId, t.kind, t.grantedAt] }),
    check("consents_kind_check", oneOf("kind", CONSENT_KINDS)),
  ],
);

export const otpChallenges = pgTable(
  "otp_challenges",
  {
    id: text("id").$type<OtpChallengeId>().primaryKey(),
    phone: text("phone_e164").$type<PhoneE164>().notNull(),
    // HMAC-SHA256 of the code keyed with OTP_PEPPER; the code itself is never stored (docs/10).
    codeHash: text("code_hash").notNull(),
    channel: text("channel").$type<OtpChannel>().notNull(),
    createdAt: instant("created_at").notNull(),
    expiresAt: instant("expires_at").notNull(),
    wrongAttempts: integer("wrong_attempts").notNull(),
    status: text("status").$type<OtpChallenge["status"]>().notNull(),
    lockedUntil: instant("locked_until"),
  },
  (t) => [
    index("otp_challenges_phone_created_idx").on(t.phone, t.createdAt),
    index("otp_challenges_expires_idx").on(t.expiresAt),
    check("otp_challenges_channel_check", oneOf("channel", OTP_CHANNELS)),
    check("otp_challenges_status_check", oneOf("status", OTP_STATUSES)),
    check("otp_challenges_wrong_attempts_check", sql`wrong_attempts >= 0`),
  ],
);

/** Accepted code requests, kept only for the one-hour counting window (docs/10). */
export const otpRequests = pgTable(
  "otp_requests",
  {
    // A log row has no domain identity: a database sequence is enough.
    seq: bigint("seq", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    phone: text("phone_e164").$type<PhoneE164>().notNull(),
    // Salted hash of the IP address, salt rotated daily; never the address (docs/10).
    ipHash: text("ip_hash").notNull(),
    channel: text("channel").$type<OtpChannel>().notNull(),
    requestedAt: instant("requested_at").notNull(),
  },
  (t) => [
    index("otp_requests_phone_requested_idx").on(t.phone, t.requestedAt),
    index("otp_requests_ip_requested_idx").on(t.ipHash, t.requestedAt),
    index("otp_requests_requested_idx").on(t.requestedAt),
    check("otp_requests_channel_check", oneOf("channel", OTP_CHANNELS)),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").$type<SessionId>().primaryKey(),
    // SHA-256 of the 32-byte random token; the token itself lives only in the cookie (docs/10).
    tokenHash: text("token_hash").notNull(),
    candidateId: text("candidate_id")
      .$type<CandidateId>()
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    createdAt: instant("created_at").notNull(),
    expiresAt: instant("expires_at").notNull(),
  },
  (t) => [
    uniqueIndex("sessions_token_hash_key").on(t.tokenHash),
    index("sessions_expires_idx").on(t.expiresAt),
    index("sessions_candidate_idx").on(t.candidateId),
  ],
);
