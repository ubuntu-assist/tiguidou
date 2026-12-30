# CLAUDE.md — Tiguidou

> Prépare ton TCF ou ton TEF Canada face à un examinateur IA, plutôt qu'en récitant des sujets par cœur.

Tiguidou prepares French-speaking candidates, mainly in Cameroon and Côte d'Ivoire, for **TCF Canada** and
**TEF Canada**, aiming at **NCLC 9–10** for Canadian immigration (Express Entry).
Its core is a real-time **AI oral examiner** (WebRTC voice) that tests the candidate's ability to adapt instead of
reciting, plus **calibrated writing correction**, a **free NCLC diagnostic** and **Mobile Money** micro-passes.
Entry is a web PWA opened from WhatsApp links; daily practice moves to an Android app (Expo).

This file is loaded in every session. Keep it accurate; update it when a rule changes.

---

## 1. Read before you code

| When | Read |
|---|---|
| Always, once per session | this file |
| Before any feature work | `docs/04-BDD-WORKFLOW.md` and the target `features/*.feature` |
| Product questions | `docs/01-PRODUCT.md` |
| Exam formats, NCLC, vocabulary | `docs/02-DOMAIN.md` |
| Services, ports, data, voice, infra | `docs/03-ARCHITECTURE.md` |
| AI examiner, prompts, calibration | `docs/05-AI-EXAMINER.md`, `docs/06-AI-PROMPTS.md`, `docs/07-CALIBRATION-AND-EVALS.md` |
| Payments | `docs/08-PAYMENTS.md` |
| UI, tokens, copy | `docs/09-DESIGN-SYSTEM.md`, `docs/12-CONTENT-GUIDELINES.md` |
| Personal data, audio, secrets | `docs/10-SECURITY-PRIVACY.md` |
| What to build next | `docs/11-ROADMAP.md` |
| Why things are the way they are | `docs/adr/` (0001–0012) |

---

## 2. How we build: BDD, outside-in, one scenario at a time

1. **The `.feature` file is the specification.** No production code without a scenario that needs it.
2. Work **one scenario at a time**: run it → watch it fail for the *right* reason (RED) → minimum code (GREEN) →
   refactor with all tests green (REFACTOR) → commit.
3. Inside a scenario, drop to unit tests (Vitest in TypeScript, pytest in Python): outside-in, double loop.
4. **Never change a `.feature` file to make a test pass.** Ambiguous scenario → stop and ask. You may propose new
   scenarios; the human approves them before you implement.
5. Steps are **declarative** (business language), never UI scripts.
6. Acceptance tests run against **fakes** for every external service (LLM, STT, TTS, LiveKit, payments, SMS,
   WhatsApp, workflow engine). Real providers only in `@contract` tests and evals.
7. Scenarios bound in Python carry the tag `@py` (audio features, recitation signals, calibration); all others are
   bound in TypeScript. One scenario is bound in exactly one language.
8. A scenario is done only when the Definition of Done (§7) holds.

Commands: `/bdd <feature-file>`, `/scenarios <idea>`, `/review`, `/eval <prompt-id>`, `/next`.
Subagents: `gherkin-author`, `bdd-reviewer`, `exam-expert`.

---

## 3. Stack

| Layer | Choice | ADR |
|---|---|---|
| Product language | TypeScript (strict), Node 22 LTS, pnpm workspaces + Turborepo | 0001 |
| ML / audio language | Python 3.12, uv, FastAPI, ruff, pyright | 0007 |
| Real-time voice | LiveKit (WebRTC) + LiveKit Agents worker (Node SDK by default, see ADR-0006 spike) | 0006 |
| LLM | Claude via Anthropic SDK, model ids from env | 0003 |
| Embeddings | open multilingual model self-hosted in `services/audio-ml` | 0012 |
| STT / TTS | streaming vendors chosen by accent benchmark, as LiveKit Agents plugins behind ports | 0003 |
| Domain | `packages/domain`: pure TypeScript, no I/O | 0001 |
| Database | PostgreSQL + pgvector, Drizzle ORM | 0008 |
| Durable workflows | Inngest (grading, payments reconciliation, verified results, purges) | 0009 |
| Web | Next.js (App Router) PWA: funnel, diagnostic, share pages, partner dashboard | 0010 |
| Mobile | Expo (React Native) Android app from milestone M9 (v1.x), LiveKit React Native SDK | 0010 |
| Styling | design tokens in `packages/ui` → Tailwind (web) and NativeWind (mobile) | — |
| Storage / CDN | Cloudflare R2 (audio, documents, share cards) + Cloudflare CDN | 0011 |
| Payments | one Mobile Money aggregator behind `PaymentProvider` | 0004 |
| Observability | OpenTelemetry, Sentry, Langfuse (LLM traces, prompt versions, cost) | 0011 |
| Product analytics / flags | PostHog | 0011 |
| BDD | `@cucumber/cucumber` + `playwright-bdd` (TS), `pytest-bdd` (Python) — same `/features` | 0002 |
| Unit | Vitest · pytest · Validation: Zod (TS), Pydantic (Py) · TS↔Py contract: OpenAPI → generated types | 0007 |

## 4. Commands

```bash
pnpm install && uv sync --project services/audio-ml
docker compose up -d       # postgres+pgvector, livekit-server (dev), inngest dev server, seaweedfs (R2 stand-in)
                           # 5432 taken locally? POSTGRES_PORT=5433 docker compose up -d (and match DATABASE_URL)
pnpm dev                   # web, examiner-agent, workflows, audio-ml
                           # the web app needs APP_ENV (copy .env.example to apps/web/.env.local)
pnpm test:unit             # Vitest
pnpm test:bdd              # Cucumber (TS steps) against fakes, judged against the undefined-scenario baseline
pnpm test:bdd:check        # Cucumber dry run: undefined and ambiguous steps (+ -- --update-baseline to rewrite it)
pnpm test:bdd:wip          # the @wip scenario you are implementing (plain strict Cucumber run)
pnpm test:bdd:py           # pytest-bdd (@py scenarios), judged against its undefined-scenario baseline
pnpm test:bdd:py:check     # pytest-bdd dry run: undefined and ambiguous steps (+ --bdd-update-baseline)
pnpm test:e2e              # playwright-bdd (@ui): production build, Chromium 360 px, Slow 3G, judged against
                           # apps/web/e2e/undefined-baseline.txt (+ -- --update-baseline to rewrite it)
pnpm lighthouse            # Lighthouse mobile audit of the web build (apps/web/.lighthouse/), fails under 90
pnpm test:all              # everything above
pnpm test:contract         # real provider sandboxes (needs secrets; never in default CI)
pnpm eval -- --prompt grader.oral.v1 --set oral-tcf     # runs the Python eval runner
pnpm contracts:gen         # audio-ml OpenAPI → packages/contracts typed client; commit it (CI fails if stale)
pnpm lint && pnpm typecheck  # includes ruff + pyright for Python
pnpm db:migrate            # applies pending migrations to DATABASE_URL (APP_ENV set; TLS in staging/production)
pnpm db:generate           # schema change → new migration in packages/db/migrations (forward-only; commit it)
```
If a command does not exist yet, create it as part of the current task and list it here. Commands not implemented
yet are stubs (`scripts/stub.mjs`): they print `[stub] … nothing was run` and exit 0, or exit 1 when `FAIL_ON_STUB=1` (set in the CI
bdd steps since Prompt 0.3). Today: `test:contract`, `eval`. `pnpm format` runs Prettier.
Versions are pinned exactly (package.json, pyproject.toml, docker-compose.yml; CI actions by full commit SHA
with the version as a comment); TypeScript stays on 6.0.x
until typescript-eslint supports 7.

## 5. Repository layout

```
apps/web/                    Next.js PWA
apps/mobile/                 Expo Android app (from M9, v1.x)
services/examiner-agent/     LiveKit Agents worker: examiner turn loop, timers, recitation live hint
services/workflows/          Inngest functions: grading, payments, share cards, verified results, purges
services/audio-ml/           Python FastAPI: audio features, recitation signals, embeddings, calibration fit
packages/domain/             entities, value objects, NCLC rules, use cases, ports
packages/config/             startup configuration (APP_ENV, thresholds), checked once; refuses to start if invalid
packages/exam-specs/         exam formats + NCLC tables as versioned YAML + loader
packages/ai/                 prompts (versioned files), Claude client, output schemas, Langfuse tracing
packages/db/                 Drizzle schema (incl. pgvector), migrations, repositories
packages/voice/              LiveKit room/token service, client helpers shared by web and mobile
packages/payments/           PaymentProvider port adapters + fake
packages/contracts/          generated TS client for audio-ml (do not edit by hand)
packages/ui/                 tokens + React (web) and React Native components
packages/test-support/       Cucumber World, fakes, builders
features/                    Gherkin (French) — the specification
evals/                       Python eval runner, manifests, reports (no personal data in git)
docs/                        product, domain, architecture, ADRs
```

---

## 6. Non-negotiable product rules

- **No affiliation.** Never imply Tiguidou is official, certified, or linked to IRCC, France Éducation international
  or the CCI Paris Île-de-France. Every public page and the app's About screen show:
  « Tiguidou est un service indépendant de préparation. Non affilié à IRCC, France Éducation international ni à la CCI Paris Île-de-France. »
- **Estimates are estimates.** Every score shows « Estimation non officielle » and a range or confidence. No promises.
- **No leaked exam content.** All items, prompts and topics are original.
- **TCF Canada / TEF Canada** only in descriptive text, never in the logo or product name.
- **Exam rules are data** (`packages/exam-specs`), with source and verification date. Hard-coding them is a bug.
- **The LLM never outputs the NCLC.** It rates criteria with evidence; deterministic domain code converts.
- **Accent fairness.** Intelligibility is assessed, never the accent.
- **Money** = integer + ISO currency (`XAF`, `XOF`). Phones in E.164. Launch countries: CM (XAF, +237) and CI (XOF,
  +225); the candidate's country sets currency and display time zone. Timestamps stored in UTC.
- **Thresholds are configuration** (docs/03 § Configuration), stated in a `Contexte` step in scenarios.
- **Voice is personal data**: consent before the first recording, retention limits, deletion on request. LiveKit
  recordings (egress) only to our R2 bucket with lifecycle rules.

## 7. Code conventions

- Hexagonal: `packages/domain` defines ports; adapters live in packages/services. Domain never imports an SDK.
- Python service = adapter behind ports (`AudioFeatureExtractor`, `RecitationSignals`, `CalibrationFitter`). The domain
  **applies** calibration mappings exported as versioned JSON; Python only **fits** them.
- Use cases `(deps) => (input) => Result`; typed results, no throwing for expected failures.
- Validate every boundary: Zod (TS), Pydantic (Py). TS calls Python only through `packages/contracts`.
- Code identifiers in English; user-facing copy in French (tutoiement); Gherkin in French.
- AI model ids from env, no fallback chain: `AI_MODEL_EXAMINER` (live examiner turns), `AI_MODEL_GRADER` (all
  grading), `AI_MODEL_FAST` (recitation explanation, diagnostic summary, turn metadata). Prompts are files
  `packages/ai/prompts/<id>.v<N>.md`; a change = new version + eval report.
- Every LLM call is traced (Langfuse) with prompt id/version, model, tokens, latency — no phone numbers or names.
- Workflow steps are idempotent; side effects only inside `step.run`.
- No secrets in git; `.env.example` lists every variable.
- Conventional commits: `feat(diagnostic): …`, `test(bdd): …`.

## 8. Definition of Done (per scenario)

- [ ] Scenario passes; all other non-`@wip` scenarios pass (`pnpm test:all`)
- [ ] Domain logic unit-tested; no untested branch in money, scoring, entitlements or calibration
- [ ] Lint and typecheck clean (ESLint, tsc, ruff, pyright)
- [ ] Copy in French per `docs/12`; non-affiliation and estimate labels where needed
- [ ] UI: works at 360 px wide and on "Slow 3G"; voice: tested with the network-impairment profile (docs/03)
- [ ] Prompt or calibration changed → eval report attached, gates respected (docs/07)
- [ ] Docs/ADR/CLAUDE.md updated if a decision or command changed

## 9. When in doubt

- Ambiguous behaviour → ask or `/scenarios`; never guess silently.
- New dependency or vendor, data-losing migration, money, audio retention → ADR + ask before merging.
- Exam facts you are not sure of → `TODO(verify)` with the official source; never invent.
- **Stop for the human only when it is mandatory to proceed**: dependency approvals, scenario approvals, product
  decisions, or content/facts you truly cannot continue without. Otherwise use test fixtures and neutral test values,
  mark `TODO`, and keep going.
