# Tiguidou — Claude Code build kit

Everything Claude Code needs to build Tiguidou with **Behaviour-Driven Development**.
Drop this folder at the root of an empty git repository, open Claude Code there, and follow `PROMPTS.md`.

## What's inside

```
CLAUDE.md                      Project memory: rules, stack, commands, Definition of Done (loaded every session)
PROMPTS.md                     Copy-paste prompts to drive Claude Code, phase by phase
docs/
  01-PRODUCT.md                Vision, users, MVP scope, pricing hypotheses, success metrics
  02-DOMAIN.md                 TCF/TEF Canada formats, NCLC, glossary (ubiquitous language)
  03-ARCHITECTURE.md           Monorepo, hexagonal design, data model, voice pipeline, infra
  04-BDD-WORKFLOW.md           Gherkin conventions, red-green-refactor loop, tags, step design
  05-AI-EXAMINER.md            Oral examiner, anti-recitation, grading pipeline, rubrics
  06-AI-PROMPTS.md             Runtime prompts (examiner, graders, feedback) with output schemas
  07-CALIBRATION-AND-EVALS.md  Golden sets, accuracy metrics, release gates, verified results
  08-PAYMENTS.md               Mobile Money passes, entitlements, webhooks, reconciliation
  09-DESIGN-SYSTEM.md          Brand tokens, components, accessibility
  10-SECURITY-PRIVACY.md       Personal data, voice recordings, consent, secrets
  11-ROADMAP.md                Milestones mapped to feature files
  12-CONTENT-GUIDELINES.md     Voice, tone, French typography, banned claims
  adr/                         Architecture Decision Records (0000 template + 11 decisions)
features/                      Gherkin specifications in French (the source of truth; @py = bound in Python)
.claude/commands/              Slash commands: /bdd, /scenarios, /review, /eval, /next
.claude/agents/                Subagents: gherkin-author, bdd-reviewer, exam-expert
```

## Stack (v2, built for the long term)

TypeScript product (Next.js PWA, Expo Android app, pure domain package) · Python audio/ML service (FastAPI) ·
LiveKit WebRTC + LiveKit Agents for the real-time examiner · Claude for examiner and grading · STT/TTS chosen by an
accent benchmark · PostgreSQL + pgvector · Inngest durable workflows · Cloudflare R2 + CDN · Mobile Money aggregator ·
Langfuse, OpenTelemetry, Sentry, PostHog · Cucumber.js + playwright-bdd + pytest-bdd. Rationale in `docs/adr/`.

## How to use it

1. `git init tiguidou && cd tiguidou`, copy this kit in, commit it.
2. Run `claude` in the folder. CLAUDE.md loads automatically.
3. Paste the prompts from `PROMPTS.md` in order. Phase 0 bootstraps the monorepo and the BDD harness,
   then each feature is built with `/bdd features/<file>.feature`.
4. You (the product owner) approve every new or changed scenario before it is implemented.

## Before you write code: fill in what only you can decide

- `TODO(verify)` items in `docs/02-DOMAIN.md`: check exam formats and NCLC tables against the official sources.
- ADR-0003 (speech-to-text / text-to-speech vendors) and ADR-0004 (Mobile Money aggregator) are **Proposed**:
  pick the vendors after the small benchmarks they describe. ADR-0006 leaves the agent language (Node vs Python)
  to the milestone M4 spike.
- Record ~10 short reference audio clips with consent for `features/analyse-audio.feature` (manifest of hand
  measurements), and gather the accent-fairness set (speakers from CM, CI, SN, CD, FR, QC).
- Prices in `docs/08-PAYMENTS.md` are hypotheses from the market research; confirm them.
- Legal review of `docs/10-SECURITY-PRIVACY.md` with a lawyer in Cameroon.
