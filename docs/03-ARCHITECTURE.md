# 03 — Architecture

## Principles
1. **Hexagonal.** Business rules in `packages/domain` (pure TypeScript). Everything else is an adapter. BDD runs the
   real domain against fakes in milliseconds.
2. **Voice quality first.** The oral examiner is the product; it runs over **WebRTC (LiveKit)**, which handles packet
   loss, jitter and changing bandwidth on mobile networks far better than raw WebSockets.
3. **Right language for each job.** TypeScript for the product; **Python** for audio analysis, statistics,
   calibration and evals.
4. **Measured AI.** Every LLM/STT/TTS call is versioned, traced, validated and evaluated.
5. **Exam rules are data.** Durable workflows for anything multi-step that must not be lost.

## System context

```
                 WhatsApp link                       daily practice (from M9)
                      │                                      │
               apps/web (Next.js PWA)                 apps/mobile (Expo, Android)
                      │  HTTPS (BFF)                         │
                      ├──────────────┬───────────────────────┘
                      │              │ WebRTC (Opus, adaptive)
                      ▼              ▼
            packages/domain    LiveKit (Cloud first; self-host option)
            use cases               │ room per oral attempt
                      │             ▼
                      │   services/examiner-agent (LiveKit Agents worker)
                      │     VAD + turn detection → STT plugin → ExaminerModel (Claude, plain-text stream) → TTS plugin
                      │     timers & task rules from domain/exam-specs; live recitation hint (audio-ml)
                      │             │ events (turns, attempt ended)
                      ▼             ▼
               PostgreSQL + pgvector ◄──── services/workflows (Inngest) ────► Claude (grader)
                      ▲                     grading · payments reconciliation · share cards ·
                      │                     verified results · retention purges
                      │                            │ HTTP (OpenAPI contract)
                      │                            ▼
                      │                 services/audio-ml (Python FastAPI)
                      │                 audio features · recitation signals · embeddings · calibration fitting
                      │
   Cloudflare R2 (audio via LiveKit egress, documents, cards) · Cloudflare CDN
   Mobile Money aggregator ──webhook──► apps/web → Inngest event      OTP: SMS / WhatsApp provider
   Observability: OpenTelemetry → traces · Sentry errors · Langfuse LLM traces · PostHog product analytics
```

## Services and packages

| Unit | Language | Responsibility | Talks to |
|---|---|---|---|
| `apps/web` | TS | PWA, diagnostic, reports, payments UI, share pages (OG images), partner dashboard, BFF route handlers | domain, db, voice, Inngest, PostHog |
| `apps/mobile` | TS | Android app: oral sessions, practice, offline packs, push | BFF API, LiveKit RN SDK |
| `services/examiner-agent` | TS | joins the attempt's LiveKit room, runs the examiner loop | domain, ai, STT/TTS plugins, db (turn persistence), audio-ml via `packages/contracts` (live recitation signals) |
| `services/workflows` | TS | Inngest functions | domain, db, ai, audio-ml client, payments |
| `services/audio-ml` | Python | `POST /features` (speech rate, articulation rate, pause ratio, fillers, STT confidence stats), `POST /recitation/signals` (adaptation gap, cross-attempt repetition, template similarity via pgvector), `POST /embeddings` (open multilingual model self-hosted in the service, ADR-0012), offline calibration fitting | Postgres (read), R2 (read audio) |
| `packages/domain` | TS | entities, rules, use cases, ports | exam-specs only |
| `packages/contracts` | TS | generated client from audio-ml OpenAPI | — |
| `packages/config` | TS | reads and checks the configuration once at startup (`APP_ENV`, then the keys below); a missing or unknown `APP_ENV` refuses to start | domain types |

Dependency rule enforced by ESLint: `packages/domain` imports nothing but `exam-specs` types. Python never writes
domain decisions to the database: it returns signals; TS use cases decide.

## Domain ports

```ts
Clock, IdGenerator
CandidateRepository, AttemptRepository, EvaluationRepository, EntitlementRepository, PaymentRepository
ExamSpecProvider          get(exam, version?) → ExamSpec
ExaminerModel             nextTurn(ctx) → ExaminerTurn            // Claude adapter
Grader                    gradeOral / gradeWriting → CriteriaRatings (no NCLC)
AudioFeatureExtractor     extract(attemptId) → AudioFeatures       // audio-ml adapter
RecitationSignals         live(turn) / full(attempt) → RecitationSignal   // audio-ml adapter (+ Claude analyser)
CalibrationProvider       mapping(promptId, modelId) → CalibrationMapping  // versioned JSON, applied by domain
VoiceRooms                createExamRoom(attempt) → { roomName, candidateToken }   // LiveKit adapter
SpeechToText, TextToSpeech   // used by the agent through LiveKit plugins; ports allow fakes and swaps
PaymentProvider, OtpSender, ShareCardRenderer
WorkflowEvents            emit(event)                               // Inngest adapter
```
Each port has a controllable fake in `packages/test-support/src/fakes`, repositories in memory, with builders for test
data in `packages/test-support/src/builders.ts` (Python fakes in `services/audio-ml/tests/fakes`). The fakes' unit tests show
how to script them (`FakePaymentProvider.willSucceed()`, `FakeExaminerModel.willSay(...)`, `FakeClock.advance(...)`).

## Data model

| Table | Key fields |
|---|---|
| `candidates` | id, phone_e164 (unique; deleted by the account-deletion job within 24 h), display_name, first_name (optional, shown on a verdict only if the candidate chooses), country (`CM`/`CI`), target_exam, target_nclc (display_name, target_exam, target_nclc null until onboarding, required before the diagnostic), created_at, deleted_at |
| `candidate_skill_targets` | candidate_id, skill, target_nclc (absent row = `candidates.target_nclc`) |
| `diagnostic_limits` | phone_hash (salted), last_completed_at, expires_at (kept 12 months after account deletion) |
| `consents` | candidate_id, kind (`voice_recording`, `calibration_use`, `marketing`), text_version, granted_at, revoked_at |
| `otp_challenges` | id, phone_e164, code_hash (HMAC-SHA256 with the `OTP_PEPPER` secret), channel, created_at, expires_at, wrong_attempts, status (`active`/`consumed`/`replaced`/`invalidated`), locked_until; deleted once expired and no longer locking the phone |
| `otp_requests` | phone_e164, ip_hash (salted, salt rotated daily), channel, requested_at; deleted once older than the one-hour counting window |
| `sessions` | id, token_hash (SHA-256 of the 32-byte random token; the token is only in the cookie, docs/10), candidate_id, created_at, expires_at (indexed); deleted once expired |
| `attempts` | id, candidate_id, exam, skill, task_code, mode, status, spec_version, livekit_room, started_at, ended_at, paused_ms |
| `turns` | attempt_id, seq, speaker, text, stt_confidence, started_ms, ended_ms, followup_type, constraint_introduced, targets_argument (metadata from the post-turn classifier) |
| `submissions` | attempt_id, text, word_count |
| `audio_features` | attempt_id, speech_rate, articulation_rate, pause_ratio, fillers_per_min, stt_conf_mean, extractor_version |
| `answer_embeddings` | turn_id, candidate_id, embedding `vector(N)`, model |
| `recitation_templates` | id, text, embedding `vector(N)`, source (`public_template` / `repeated_user_answer`), added_at |
| `evaluations` | attempt_id, criteria jsonb, raw_score, nclc, nclc_min, nclc_max, confidence, recitation_score, flags, model_id, prompt_version, calibration_version, calibration_provisional, spec_version |
| `items`, `item_responses` | original comprehension items and answers |
| `products`, `payments`, `entitlements` | see docs/08 |
| `verdicts` | public slug, evaluation_id, card_key |
| `verified_results` | candidate_id, exam, test_date, scores jsonb, document_key, status, consent_id |

Schema in `packages/db/src/schema.ts` (Drizzle); ids come from the domain `IdGenerator` (a log row such as
`otp_requests` only has a database sequence); every instant is a `timestamptz`, sessions run in UTC. Allowed values
are `check` constraints, compiled against the domain's union types. Migrations are generated by `pnpm db:generate`
into `packages/db/migrations` and are **forward-only**: a committed migration is never edited; a change is a new
migration. CI fails if the schema and the migrations disagree or if a committed migration was modified. The Drizzle
repositories pass the same repository contract tests as the in-memory fakes (`@tiguidou/test-support/contracts`), on
the CI Postgres service.

pgvector indexes (HNSW) on `answer_embeddings` and `recitation_templates`. Audio and documents live in R2; rows keep keys.
All timestamps are stored in UTC; the UI displays them in the candidate's country zone (docs/01).

## Oral session flow

```
1. Candidate taps "Commencer" → BFF: use case startOralAttempt (checks consent, entitlement, fair-use cap, exam spec)
2. VoiceRooms.createExamRoom → LiveKit room + short-lived candidate token (≤ 15 min, room-scoped)
3. Agent worker is dispatched to the room with attempt metadata
4. Loop: candidate speaks → turn detection → STT final → RecitationSignals.live (audio-ml, ≤ 150 ms budget)
         → domain builds the turn instruction (recitation hint, closing flag, constraint allowed or not)
         → ExaminerModel.nextTurn (Claude `AI_MODEL_EXAMINER`, plain French text streamed)
         → stream guardrails (max length, French-only check, cut-off) → TTS streamed into the room
         → turn persisted (resume-safe) → post-turn classifier (`AI_MODEL_FAST`, off the critical path)
           stores followup_type / constraint_introduced / targets_argument
5. Timers, task end and the closing moment are **domain code** driven by the exam spec; the model only phrases the
   closing when told to. Disconnections pause the timer (paused_ms); reconnect resumes the same room
6. End → LiveKit egress has stored audio in R2 → WorkflowEvents.emit("attempt/ended")
7. Inngest grading workflow: features (audio-ml) → full recitation signals → Grader (Claude `AI_MODEL_GRADER`, n=3)
   → domain: median band per criterion → weighted mean → calibration mapping → NCLC table → Evaluation → report
   → optional verdict card
```
Latency budget at end of turn: turn detection ≤ 300 ms, STT final ≤ 250 ms, live recitation signals ≤ 150 ms,
Claude first text token ≤ 550 ms (plain text, no JSON to wait for), TTS first audio ≤ 250 ms after the first text
chunk → **p50 ≤ 1.5 s**, p95 ≤ 2.5 s. The post-turn classifier is outside the budget.

**Degraded mode "talkie-walkie":** if WebRTC cannot hold (measured RTT/packet loss above thresholds), the client
records a turn locally (Opus) and uploads it; the same use cases process it turn by turn.

**Network-impairment test profile** (for DoD): 300 ms RTT, 3 % packet loss, 400 kbps down / 150 kbps up, jitter 50 ms.

## Web and mobile
- Web PWA: first load of the diagnostic ≤ 250 KB JS gzipped, subset fonts, AVIF/WebP, offline app shell.
- Mobile (Expo): same domain types and tokens; offline practice packs (SQLite), push reminders, background-safe
  audio session handling; distributed via Play Store and a direct APK link for partner centres if needed.
- Both show data usage per session.

### Web composition root and sign-in (apps/web/src/server)
- `services.ts` builds the use cases' adapters once per server process. `local` and `test` installations run on
  in-memory repositories and the fake OTP sender (the acceptance and e2e setup). Staging and production run on the
  Drizzle repositories (one TLS pool per process); until an SMS/WhatsApp provider is chosen (ADR pending), their
  sender refuses every send, so sign-in answers « Le code n'a pas pu être envoyé ».
- `instrumentation.ts` checks the configuration at startup and exits on an invalid one (missing or short secrets in
  staging and production, wrong thresholds).
- Real adapters: `SecureCodeGenerator` (`crypto.randomInt`), `HmacSecretHasher` (HMAC-SHA256 keyed with
  `OTP_PEPPER`), `DailySaltedConnectionKeys` (HMAC of the IP address with a random salt replaced every UTC day).
- Sessions: `tg_session` cookie (random token + HMAC signature with `SESSION_SECRET`; httpOnly, Secure, SameSite=Lax,
  30 days), server-side session extended at each read, cookie lifetime refreshed by `proxy.ts`; a new token at every
  sign-in. Stored through `SessionRepository` (only the token's SHA-256).
- Each code request first runs `purgeExpiredRecords` (settled codes, requests past the hour, expired sessions).
- Test-only `GET /api/test/otp`: see docs/10.

## Infrastructure
- **LiveKit Cloud** at launch (edge network, no media servers to operate); self-hosting stays possible (same APIs).
- App compute: containers (web, agent workers, audio-ml) in the region with the best measured latency from Douala and
  Abidjan (run the ping test before choosing; Western Europe is the default candidate). Agent workers scale on
  concurrent rooms.
- Managed PostgreSQL with pgvector; Inngest Cloud; Cloudflare R2 + CDN; Sentry; Langfuse (cloud or self-hosted);
  PostHog (EU instance).
- Environments (`APP_ENV`): `local` (docker compose), `test`, `staging`, `production`; feature flags in PostHog.
  `staging` follows the production rules (e.g. refuses unverified exam specs).
- Purge workflows (Inngest, scheduled): voice retention, verified-result documents, account deletion (incl. Langfuse
  traces by attempt id, docs/10).

## Configuration (env or config files; never hard-coded)

| Key | Default | Meaning |
|---|---|---|
| `AI_MODEL_EXAMINER` | — | live examiner turns |
| `AI_MODEL_GRADER` | — | all grading (oral, writing, diagnostic productions) |
| `AI_MODEL_FAST` | — | light tasks: recitation explanation, diagnostic summary, post-turn classification |
| `RECITATION_LIVE_THRESHOLD` | 0.7 | live recitation score above which the next turn must be a detail follow-up |
| `RECITATION_REPORT_THRESHOLD` | 0.75 | post-task recitation score above which the report shows the « Spontanéité » section |
| `DIAG_MIN_SPEECH_S` | 30 | below this much speech, the diagnostic oral is « estimation impossible » |
| `DIAG_STAGE1_LEVEL` | B2 | CEFR level of the 8 first-stage comprehension items |
| `DIAG_ROUTE_UP_MIN` / `DIAG_ROUTE_SAME_MIN` | 6 / 4 | stage-1 score (out of 8) for stage 2 at C1 / at B2; below → B1 |
| `DIAG_LEVEL_PASS_RATIO` | 0.70 | share of correct answers for a CEFR level to count as reached |
| `EXAMINER_CONSTRAINT_REQUIRED_AT` | 0.5 | share of the T2 exchange time after which, with no constraint yet, the next turn must introduce one |
| `FAIR_USE_ORAL_PER_DAY` / `FAIR_USE_WRITING_PER_DAY` | 20 / 20 | pass fair-use caps (docs/08) |
| `PAYMENT_RECONCILE_EVERY_MIN` / `PAYMENT_EXPIRE_AFTER_H` | 15 / 24 | reconciliation cadence and expiry (docs/08) |
| `OTP_EXPIRY_MIN` / `OTP_MAX_ATTEMPTS` / `OTP_LOCKOUT_MIN` | 5 / 5 / 15 | OTP expiry, wrong codes before lockout, lockout length (docs/10) |
| `OTP_MAX_PER_PHONE_PER_HOUR` / `OTP_MAX_PER_IP_PER_HOUR` | 3 / 60 | OTP request limits, rolling hour (docs/10); per IP is only an anti-abuse ceiling (carrier-grade NAT) |
| `LIVEKIT_TOKEN_TTL_MIN` / `S3_SIGNED_URL_TTL_MIN` | 15 / 10 | candidate token and signed URL lifetimes (docs/10) |

`.env.example` lists every variable (infrastructure, providers and the keys above).

No fallback chain between model ids.
- Cost per attempt tracked (LiveKit minutes, STT seconds, TTS characters, tokens); alert if a 7-day pass user costs
  more than the target share of the price.
