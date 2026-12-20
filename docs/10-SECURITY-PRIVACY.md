# 10 — Security and privacy

> Not legal advice. Have a lawyer in Cameroon review this before launch. Relevant texts to check include
> Cameroon's personal data protection law (Law No. 2024/017 of 23 December 2024 — TODO(verify) and its
> implementing rules), Côte d'Ivoire Law No. 2013-450 on personal data, and, if serving users in Canada, PIPEDA.

## Data we hold
| Data | Sensitivity | Retention (default) |
|---|---|---|
| Phone number, display name, country | personal | while account active + 12 months |
| Voice recordings | personal, biometric-adjacent | **90 days**, or longer only with `calibration_use` consent (max 24 months) |
| Transcripts, texts, evaluations | personal | while account active; pseudonymised for evals |
| Official result documents | sensitive | document deleted 30 days after verification; extracted scores kept with consent |
| Payment records | financial/legal | as required by accounting law (TODO(verify) duration) |

## Consent (feature `conformite.feature`)
- Before the first recording: clear screen « Ta voix sera enregistrée pour évaluer ton oral… » with retention period;
  explicit opt-in; recorded with text version.
- Separate, optional consents: `calibration_use`, `marketing` (WhatsApp/SMS). Revocable in settings.
- "Supprimer mon compte" in settings: deletes audio and documents within 7 days, anonymises the rest.

## Voice infrastructure and storage
- LiveKit tokens: short-lived (≤ 15 min), scoped to one room, candidate can only publish audio.
- Recordings via LiveKit egress go **only** to our Cloudflare R2 bucket; R2 lifecycle rules enforce retention.
- Rooms are named with opaque attempt ids, never phone numbers.

## Observability and analytics
- Langfuse traces: pseudonymous attempt ids; transcripts allowed (needed for evals) but subject to the same
  retention and deletion as attempts; no phone numbers or names.
- PostHog: no transcripts, no audio, no phone numbers; person profiles keyed by candidate id; EU instance.
- Sentry: scrub request bodies on audio, OTP and payment routes.

## AI providers
- Send the minimum: no phone numbers or names in prompts; attempt ids are pseudonymous.
- Use provider options for zero/limited data retention where available; document each provider's data terms in its ADR.
- Never use candidate data to train third-party models.

## Application security
- OTP: 6 digits, hashed, 5-minute expiry, max 5 attempts, rate limit per phone and IP, SIM-swap aware copy.
- Sessions: httpOnly secure cookies, rotation on login, 30-day sliding expiry.
- Webhooks: signature verification + status re-check; replay protection.
- Object storage: private buckets, signed URLs (≤ 10 min), server-side encryption.
- Secrets in the platform secret manager; `.env.example` only in git; secret scanning in CI.
- Admin back-office: separate role, 2FA, audit log for any access to audio, documents or payments.
- Dependency scanning and lockfile; OWASP ASVS L1 checklist before launch.
- Prompt injection: transcripts and texts are always delimited and treated as data; model outputs validated; the model
  has no tools that can act on accounts.
