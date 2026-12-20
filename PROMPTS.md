# PROMPTS.md — Driving Claude Code, phase by phase

Paste these prompts into Claude Code in order. Each phase ends with a commit. Stay in the loop: approve scenarios,
answer questions, test on your phone. Tip: start a phase in **plan mode** (Shift+Tab) for the big ones, read the
plan, then let it execute.

---

## Phase 0 — Bootstrap (M0)

### 0.1 Understand the project
```
Read CLAUDE.md and every file in docs/ and features/. Then give me:
1) a 10-line summary of Tiguidou in your own words,
2) the list of open questions or contradictions you found in the docs,
3) the TODO(verify) items I must check myself.
Do not write code yet.
```

### 0.2 Monorepo skeleton (TypeScript + Python)
```
Create the monorepo described in docs/03-ARCHITECTURE.md and CLAUDE.md §5, following ADR-0001 and ADR-0007:
- pnpm workspaces + Turborepo, Node 22, TypeScript strict, ESLint (import boundary: packages/domain imports nothing
  but exam-specs types), Prettier, Vitest. Empty apps/web, services/examiner-agent, services/workflows and every
  package with a package.json and one placeholder test. Do NOT create apps/mobile yet (milestone M9).
- services/audio-ml: Python 3.12 with uv, FastAPI hello endpoint, Pydantic, ruff, pyright, pytest. Turbo tasks wrap
  the uv commands so `pnpm lint`, `pnpm typecheck` and `pnpm test:unit` cover Python too.
- docker-compose.yml: postgres with pgvector, livekit-server (dev mode), inngest dev server, S3-compatible R2 stand-in (SeaweedFS, ADR-0011).
- .env.example with every variable mentioned in the docs; scripts from CLAUDE.md §4 (stubs allowed).
- GitHub Actions: lint → typecheck → unit → bdd, for both languages, with pnpm and uv caching.
Show me the tree, run everything, commit "chore: bootstrap monorepo".
```

### 0.3 BDD harness (both languages)
```
Following docs/04-BDD-WORKFLOW.md and ADR-0002:
- TypeScript: @cucumber/cucumber with tsx reading /features, French Gherkin, World in packages/test-support with a
  FakeClock fixed to 2027-03-01T09:00:00+01:00, parameter types {montant}, {nclc}, {plage}, {durée}, {téléphone}.
  Profiles: default (excludes @wip @ui @contract @slow @py @mobile), wip, ui. playwright-bdd for @ui.
- Python: pytest-bdd (>= 8) in services/audio-ml collecting only @py scenarios from /features. First verify that
  `# language: fr` parses (dry run on features/analyse-audio.feature); if not, tell me and propose behave instead.
- CI: dry-run checks for undefined/ambiguous steps in both runners.
- CI: in the bdd step of .github/workflows/ci.yml set FAIL_ON_STUB to "1", so a stub command fails the step.
Run both suites: every scenario reported as undefined, nothing crashing. Commit.
```

### 0.4 Ports, fakes and contracts
```
In packages/domain/src/ports define the ports listed in docs/03 (repositories, ExamSpecProvider, ExaminerModel,
Grader, AudioFeatureExtractor, RecitationSignals, CalibrationProvider, VoiceRooms, SpeechToText, TextToSpeech,
PaymentProvider, OtpSender, ShareCardRenderer, WorkflowEvents, Clock, IdGenerator). Implement a controllable fake for
each in packages/test-support/fakes, with unit tests. In-memory repositories first. No SDK imports in domain.
Then set up `pnpm contracts:gen`: FastAPI OpenAPI → packages/contracts typed client, with a CI check that fails when
the generated client is stale. Commit.
```

### 0.5b Observability baseline
```
Add Sentry (web + services), OpenTelemetry tracing across web → workflows → audio-ml, PostHog in apps/web with no
personal data (docs/10), and a Langfuse-traced wrapper in packages/ai for every Claude call (prompt id/version, model,
tokens, latency). All behind env flags, disabled in tests. Commit.
```

### 0.5 Exam specs + compliance basics
```
/bdd features/exam-specs.feature
```
then
```
/bdd features/conformite.feature
```
(Only the scenarios tagged @mvp that don't need later milestones; leave the others @wip and tell me which.)

### 0.6 Design tokens and app shell
```
Implement packages/ui from docs/09-DESIGN-SYSTEM.md: tokens.css, Tailwind config, self-hosted font subsets
(I will put the font files in packages/ui/fonts — tell me exactly which files you need), Button, Card, NclcBadge,
NonAffiliationFooter, and a mobile app shell in apps/web with the footer on every page. Copy logos/icons from the
brand kit (I'll drop tiguidou-identite/ at the repo root). Check 360 px width and Lighthouse mobile. Commit.
```

---

## Phase 1+ — One feature at a time

For each feature in the roadmap order (docs/11):
```
/bdd features/<file>.feature
```
The command makes Claude: read the feature, propose missing scenarios, implement scenario by scenario with
red-green-refactor, and stop for your approval when a scenario is ambiguous.

Order (docs/11): `auth-telephone` → `diagnostic` + `diagnostic-comprehension` + `progression` → `correction-ecrite`
→ M4 spike → `examinateur-oral-tcf` + `analyse-audio` + `consentements` → `anti-recitation` → `paiement-pass` +
`recus` → `partage-verdict` (end of MVP) → Android app → `resultats-verifies` + `calibration`.

### M4 — Voice spike and benchmarks (before the oral examiner)
```
Read ADR-0003 and ADR-0006.
1) In evals/voice/ (Python), write a benchmark measuring, for the STT vendors I list, word error rate on
   evals/data/accent-fairness (manifest.csv: file, speaker_country, reference_text), gap between countries, streaming
   final latency and cost per minute; and TTS first-audio latency and cost. Markdown report; don't pick a vendor.
2) Spike TCF tâche 1 as a LiveKit agent twice: Agents for Node (reusing packages/domain) and Agents for Python.
   Compare turn-detection quality, interruption handling, available plugins, latency p50/p95 under the
   network-impairment profile from docs/03, including Claude's first text token against the 550 ms budget. Report and recommend; I decide and you update ADR-0006.
3) Measure latency from a VPS in Douala/Abidjan (or a phone on 4G) to the candidate hosting regions; report.
4) ADR-0012: benchmark 2–3 open multilingual embedding models in audio-ml (p50/p95 latency on a 60-second answer,
   live recitation path ≤ 150 ms end to end); report and recommend.
```

### M9 — Android app (v1.x)
```
Read ADR-0010. Create apps/mobile with Expo (TypeScript), NativeWind theme from packages/ui tokens, the versioned BFF
API client, phone sign-in, oral session with the LiveKit React Native SDK, offline practice packs (SQLite) and push
reminders. Bind the @mobile scenarios with Maestro. Implement with /bdd, feature by feature.
```

### Real adapters (after the fakes are green)
```
Implement the <Anthropic | STT vendor | TTS vendor | aggregator | SMS> adapter for the <Port> port in <package>.
Read the vendor's current official docs first (ask me for the link if needed). Model ids/keys from env only.
Add @contract scenarios that hit the sandbox. Do not change domain code unless a port is genuinely missing something;
if so, explain first.
```

### Prompts and evals
```
/eval grader.writing.v1
```
```
Create grader.oral.v2 improving <weakness from the last eval report>. Keep v1. Run evals comparing v1 and v2 and
show the report. Do not switch the default until I approve.
```

---

## Everyday prompts

**Add behaviour**
```
/scenarios Le candidat peut reprendre une tâche orale interrompue par une coupure réseau
```

**Fix a bug the BDD way**
```
Bug: <describe>. First write a scenario (or unit test) reproducing it and show me it fails. Then fix it.
```

**Review before commit**
```
/review
```

**What next**
```
/next
```

**Refactor safely**
```
Refactor <module> to <goal>. All scenarios and tests must stay green; no behaviour change; no .feature edits.
```

**Keep the memory accurate**
```
Update CLAUDE.md with what changed in this session (commands, conventions, decisions). Keep it concise.
```
