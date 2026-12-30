# 10 — Security and privacy

> Not legal advice. Have a lawyer in Cameroon review this before launch. Relevant texts to check include
> Cameroon's personal data protection law (Law No. 2024/017 of 23 December 2024 — TODO(verify) and its
> implementing rules), Côte d'Ivoire Law No. 2013-450 on personal data, and, if serving users in Canada, PIPEDA.

## Data we hold
| Data | Sensitivity | Retention (default) |
|---|---|---|
| Phone number, display name, first name, country | personal | while account active; **deleted on account deletion** |
| Salted hash of the phone number | pseudonymous | 12 months after account deletion, only to enforce the free-diagnostic limit |
| Voice recordings | personal, biometric-adjacent | **90 days**, or longer only with `calibration_use` consent (max 24 months) |
| Transcripts, texts, evaluations | personal | while account active; pseudonymised for evals |
| Official result documents | sensitive | document deleted 30 days after verification; extracted scores kept with consent |
| Payment records | financial/legal | as required by accounting law (TODO(verify) duration); pseudonymised on account deletion, visible only to accounting |
| Sign-in codes (keyed hash only) | security | deleted once expired and no longer locking the phone |
| Code requests (phone, salted IP hash) | security | deleted once older than the one-hour counting window |
| Sessions (SHA-256 of the token only) | security | deleted once expired (30 days after the last use) |

Expired records are **deleted**, not flagged: `purgeExpiredRecords` (domain) runs on each code request for now and
moves to a scheduled Inngest purge later.

## Consent (feature `conformite.feature`)
- Before the first recording: clear screen « Ta voix sera enregistrée pour évaluer ton oral… » with retention period;
  explicit opt-in; recorded with text version.
- Separate, optional consents: `calibration_use`, `marketing` (WhatsApp/SMS), **off by default** (explicit opt-in).
  Revocable in settings (feature `consentements.feature`). Service messages (OTP, pass activation) do not need
  `marketing`.
- After revoking `calibration_use`, recordings older than 90 days are deleted at the next purge.
- Revoking `calibration_use`: the candidate's data is excluded from the **next** calibration refits; mappings already
  fitted are aggregates and stay (TODO(verify) with the lawyer).
- "Supprimer mon compte" in settings: deletes the phone number **within 24 h** (only a salted hash is kept 12 months
  for the free-diagnostic limit), deletes audio and documents within 7 days, purges the Langfuse traces of the
  candidate's attempts **within 7 days** (purge workflow by attempt id), pseudonymises payment records, anonymises
  the rest. Recordings kept longer under `calibration_use` are deleted too.
  TODO(verify) with the lawyer: whether features derived from a deleted recording that was already used in a
  calibration fit (embeddings, audio features in the calibration set) must also be deleted within 7 days.

## Voice infrastructure and storage
- LiveKit tokens: short-lived (≤ 15 min), scoped to one room, candidate can only publish audio.
- Recordings via LiveKit egress go **only** to our Cloudflare R2 bucket; R2 lifecycle rules enforce retention.
- Rooms are named with opaque attempt ids, never phone numbers.

## Observability and analytics
- Langfuse traces: pseudonymous attempt ids; transcripts allowed (needed for evals) but subject to the same
  retention and deletion as attempts, enforced by an Inngest purge workflow that deletes traces by attempt id;
  no phone numbers or names.
- PostHog: no transcripts, no audio, no phone numbers; person profiles keyed by candidate id; EU instance.
- Sentry: scrub request bodies on audio, OTP and payment routes.

## AI providers
- Send the minimum: no phone numbers, names, country, city or accent metadata in prompts; attempt ids are pseudonymous.
- Embeddings are computed by an open model self-hosted in audio-ml: answer text does not leave our infrastructure
  for embeddings (ADR-0012).
- Use provider options for zero/limited data retention where available; document each provider's data terms in its ADR.
- Never use candidate data to train third-party models. TODO(verify), launch-blocking: every provider's contract
  confirms it (vendor ADRs) before the consent text may say so (docs/12).

## Application security
- OTP: 6 digits from a secure random source, stored as HMAC-SHA256 with a server-side secret (`OTP_PEPPER`), never
  plain SHA or bcrypt; valid strictly before its 5-minute expiry; single use; a new code invalidates the previous one.
  5 wrong codes → code invalidated and a **15-minute lockout** for that phone (all channels). Requests limited to
  **3 codes per phone per rolling hour** (a send the provider reports as failed does not count; the SMS resend
  after it does) and **60 per IP per hour**:
  the per-IP limit is only an anti-abuse ceiling, because mobile operators in CM and CI put many subscribers behind
  one shared address (carrier-grade NAT), and cybercafés do too. The per-phone limit is the real protection.
  WhatsApp is the default channel; if delivery fails, SMS is offered, never sent automatically. SIM-swap aware copy
  (docs/12).
- IP addresses for rate limiting: only a salted hash, kept for the one-hour window, salt rotated daily.
- `OTP_PEPPER` and `SESSION_SECRET`: startup fails in staging and production if either is missing or shorter than
  32 bytes. Local and test installations may run without them (a fixed development value is used).
- Test-only endpoint (e2e reads the last code sent): exists only when `APP_ENV` is `local` or `test` **and** the
  request carries the `E2E_TEST_TOKEN` header value; otherwise it answers 404. A unit test proves the 404 in staging
  and production.
- Phone numbers normalised to E.164: CM +237 (9 digits), CI +225 (10 digits).
- Sessions: httpOnly, secure, SameSite=Lax cookie holding a random 32-byte token signed with `SESSION_SECRET`;
  storage keeps only the token's SHA-256, so a database leak cannot be replayed as cookies; rotated at sign-in;
  30-day sliding expiry.
- Database: `DATABASE_URL` required in staging and production, over TLS with a verified server certificate (URL
  settings that weaken it are refused at startup); one pool per process (`DB_POOL_MAX`, default 10).
- Webhooks: signature verification + status re-check; replay protection.
- Object storage: private buckets, signed URLs (≤ 10 min), server-side encryption.
- Secrets in the platform secret manager; `.env.example` only in git; secret scanning in CI.
- Admin back-office: separate role, 2FA, audit log for any access to audio, documents or payments.
- Dependency scanning and lockfile; OWASP ASVS L1 checklist before launch.
- Prompt injection: transcripts and texts are always delimited and treated as data; model outputs validated; the model
  has no tools that can act on accounts.
