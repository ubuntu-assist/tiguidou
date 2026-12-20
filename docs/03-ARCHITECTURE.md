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
                 WhatsApp link                       daily practice (from M8)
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
                      │     VAD + turn detection → STT plugin → ExaminerModel (Claude) → TTS plugin
                      │     timers & task rules from domain/exam-specs; live recitation hint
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
| `services/examiner-agent` | TS | joins the attempt's LiveKit room, runs the examiner loop | domain, ai, STT/TTS plugins, db (turn persistence) |
| `services/workflows` | TS | Inngest functions | domain, db, ai, audio-ml client, payments |
| `services/audio-ml` | Python | `POST /features` (speech rate, articulation rate, pause ratio, fillers, STT confidence stats), `POST /recitation/signals` (adaptation gap, cross-attempt repetition, template similarity via pgvector), `POST /embeddings`, offline calibration fitting | Postgres (read), R2 (read audio) |
| `packages/domain` | TS | entities, rules, use cases, ports | exam-specs only |
| `packages/contracts` | TS | generated client from audio-ml OpenAPI | — |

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
Each port has a controllable fake in `packages/test-support/fakes` (Python fakes in `services/audio-ml/tests/fakes`).

## Data model

| Table | Key fields |
|---|---|
| `candidates` | id, phone_e164 (unique), display_name, country, target_exam, target_nclc, created_at, deleted_at |
| `consents` | candidate_id, kind (`voice_recording`, `calibration_use`, `marketing`), text_version, granted_at, revoked_at |
| `otp_challenges` | phone_e164, code_hash, channel, expires_at, attempts |
| `attempts` | id, candidate_id, exam, skill, task_code, mode, status, spec_version, livekit_room, started_at, ended_at, paused_ms |
| `turns` | attempt_id, seq, speaker, text, stt_confidence, started_ms, ended_ms, followup_type |
| `submissions` | attempt_id, text, word_count |
| `audio_features` | attempt_id, speech_rate, articulation_rate, pause_ratio, fillers_per_min, stt_conf_mean, extractor_version |
| `answer_embeddings` | turn_id, candidate_id, embedding `vector(N)`, model |
| `recitation_templates` | id, text, embedding `vector(N)`, source (`public_template` / `repeated_user_answer`), added_at |
| `evaluations` | attempt_id, criteria jsonb, raw_score, nclc, nclc_min, nclc_max, confidence, recitation_score, flags, model_id, prompt_version, calibration_version, spec_version |
| `items`, `item_responses` | original comprehension items and answers |
| `products`, `payments`, `entitlements` | see docs/08 |
| `verdicts` | public slug, evaluation_id, card_key |
| `verified_results` | candidate_id, exam, test_date, scores jsonb, document_key, status, consent_id |

pgvector indexes (HNSW) on `answer_embeddings` and `recitation_templates`. Audio and documents live in R2; rows keep keys.

## Oral session flow

```
1. Candidate taps "Commencer" → BFF: use case startOralAttempt (checks consent, entitlement, exam spec)
2. VoiceRooms.createExamRoom → LiveKit room + short-lived candidate token (≤ 15 min, room-scoped)
3. Agent worker is dispatched to the room with attempt metadata
4. Loop: candidate speaks → turn detection → STT final → RecitationSignals.live (fast path, ≤ 150 ms budget)
         → ExaminerModel.nextTurn (Claude, streamed) → TTS streamed into the room
         → turn persisted (resume-safe)
5. Timer from exam spec; disconnections pause the timer (paused_ms); reconnect resumes the same room
6. End → LiveKit egress has stored audio in R2 → WorkflowEvents.emit("attempt/ended")
7. Inngest grading workflow: features (audio-ml) → full recitation signals → Grader (Claude, n=3)
   → domain applies calibration mapping + NCLC table → Evaluation → report → optional verdict card
```
Latency budget at end of turn: turn detection ≤ 300 ms, STT final ≤ 250 ms, Claude first token ≤ 700 ms,
TTS first audio ≤ 250 ms → **p50 ≤ 1.5 s**, p95 ≤ 2.5 s.

**Degraded mode "talkie-walkie":** if WebRTC cannot hold (measured RTT/packet loss above thresholds), the client
records a turn locally (Opus) and uploads it; the same use cases process it turn by turn.

**Network-impairment test profile** (for DoD): 300 ms RTT, 3 % packet loss, 400 kbps down / 150 kbps up, jitter 50 ms.

## Web and mobile
- Web PWA: first load of the diagnostic ≤ 250 KB JS gzipped, subset fonts, AVIF/WebP, offline app shell.
- Mobile (Expo): same domain types and tokens; offline practice packs (SQLite), push reminders, background-safe
  audio session handling; distributed via Play Store and a direct APK link for partner centres if needed.
- Both show data usage per session.

## Infrastructure
- **LiveKit Cloud** at launch (edge network, no media servers to operate); self-hosting stays possible (same APIs).
- App compute: containers (web, agent workers, audio-ml) in the region with the best measured latency from Douala and
  Abidjan (run the ping test before choosing; Western Europe is the default candidate). Agent workers scale on
  concurrent rooms.
- Managed PostgreSQL with pgvector; Inngest Cloud; Cloudflare R2 + CDN; Sentry; Langfuse (cloud or self-hosted);
  PostHog (EU instance).
- Environments: `local` (docker compose), `staging`, `production`; feature flags in PostHog.
- Cost per attempt tracked (LiveKit minutes, STT seconds, TTS characters, tokens); alert if a 7-day pass user costs
  more than the target share of the price.
