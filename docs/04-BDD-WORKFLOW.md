# 04 — BDD workflow

## The loop (double loop, outside-in)

```
Discovery (human + Claude)          Formulation                 Automation
  example mapping on a story  ──►  Gherkin scenarios  ──►  RED → GREEN → REFACTOR, one scenario at a time
                                    (approved by PO)            inner loop: unit tests for domain code
```

1. **Discovery.** For a story, list rules and concrete examples (example mapping: rules = blue cards,
   examples = green, questions = red). Unanswered questions block the story.
2. **Formulation.** Write scenarios in `features/<area>.feature` (French Gherkin). The product owner approves them.
3. **Automation**, for each scenario:
   - Tag it `@wip`, run `pnpm test:bdd -- --tags @wip`: it must fail on a missing step or a business assertion,
     not on a crash or typo.
   - Implement step definitions (thin: they call use cases or the API, never contain business logic).
   - Go inside: write a failing Vitest test for the domain rule, make it pass, repeat.
   - Scenario green → refactor → remove `@wip` → run the whole suite → commit.

## Acceptance test levels

| Level | Tool | Runs against | Tag | Use for |
|---|---|---|---|---|
| Domain/API (TS) | `@cucumber/cucumber` | use cases, BFF handlers, workflow functions + fakes | default | business rules, money, entitlements, scoring, examiner loop logic |
| Python service | `pytest-bdd` | audio-ml functions/endpoints with fixtures (short reference audio clips, fake DB) | `@py` | audio features, recitation signals, calibration fitting |
| UI web | `playwright-bdd` (`apps/web/playwright.config.ts`, 360 px, fr-CM, Africa/Douala) | running web app with fake adapters | `@ui` | critical journeys only |
| UI mobile | Maestro flows (later, M9) | Expo dev build with fakes | `@mobile` | oral session and offline packs on Android |

One scenario is bound in **one** language (`@py` → Python, otherwise TypeScript); `@ui`/`@mobile` scenarios
additionally get browser/device bindings. The TypeScript Cucumber profile excludes `@py`; pytest-bdd only collects `@py`.

### pytest-bdd setup
- pytest-bdd 9.0.1 (official Gherkin parser): `# language: fr` verified on all feature files in Prompt 0.3, so
  `behave` is not needed.
- `services/audio-ml/tests/bdd/test_features.py` loads every feature file; its `conftest.py` keeps only `@py`
  scenarios (minus `@wip @ui @contract @slow @mobile`), adds the dry run (`--bdd-dry-run`, built on pytest-bdd's
  step lookup because pytest-bdd has no dry run or ambiguity check of its own) and applies the baseline. Step
  definitions go in `tests/bdd/steps/<area>.py`. `pnpm test:unit` leaves `tests/bdd` out.
- Fixtures: short clips **recorded by the team with consent**, with a manifest of expected measurements (e.g. speech
  rate measured by hand). The manifest is in git (`tests/fixtures/audio/manifest.csv`); the clips are **not**: the
  repository is public and voice is personal data. They are fetched from private storage into
  `tests/fixtures/audio/` (git-ignored) before the `@py` audio scenarios run. CI fails if any audio file
  (`.wav .opus .mp3 .m4a .webm`) or anything under `evals/data/` is committed (`scripts/check-forbidden-files.sh`).
- Same rules as TS: thin steps calling service functions; logic unit-tested with pytest.

### Agent and workflow testing
- The examiner loop is a domain use case (`runExaminerTurn`) tested with Cucumber + fakes; the LiveKit agent is a thin
  adapter around it with a few `@contract` tests against a local `livekit-server`.
- Inngest functions are tested by invoking their handlers with a fake `step` that records steps (idempotency checks).

## Gherkin conventions

- Language header `# language: fr`. Keywords: `Fonctionnalité`, `Contexte`, `Règle`, `Scénario`,
  `Plan du scénario`, `Exemples`, `Étant donné que`, `Quand`, `Alors`, `Et`, `Mais`. The other official French forms
  of *Given* are valid too: `Étant donné qu'…`, `Étant donné l'…`, `Étant donné la …`, `Étant donné une …`,
  `Étant donné deux …`.
- One `Fonctionnalité` per file, with a user-story header:
  ```
  Fonctionnalité: Diagnostic NCLC gratuit
    En tant que candidat au TCF Canada
    Je veux connaître mon niveau réel
    Afin de ne pas payer l'examen trop tôt
  ```
- Group with `Règle:` (one business rule each); 1–6 scenarios per rule.
- **Declarative steps**: describe intent and outcome, not clicks. ✅ `Quand je termine le diagnostic`
  ❌ `Quand je clique sur "Terminer"`.
- Each scenario tests one behaviour; ≤ 8 steps; no `Et` chains of 5 conditions.
- Concrete examples with real values (`2 500 FCFA`, `NCLC 8–9`), not "valid data".
- Use `Plan du scénario` for tables of examples (e.g. score → NCLC).
- No technical words in steps (no "API", "base de données", "JSON", "200").
- Persona names: Aïcha (Douala, MTN MoMo), Koffi (Abidjan, Orange Money / Wave).
- **Configurable thresholds are stated in a `Contexte` step** (e.g. « Et que le seuil de relance est 0,7 »), never
  left implicit.
- Environments in Gherkin: « développement » = `local`/`test`, « préproduction » = `staging`, « production » =
  `production` (`APP_ENV`, docs/03).
- Business words in Gherkin: « examinateur » = the examiner (`ExaminerModel`), « correcteur » = the grader
  (`Grader`), « correspondance » = the calibration mapping, « agrégateur » = the payment aggregator.
- **Exam facts are spec-driven**: scenarios give neutral test values (« 120 secondes de préparation puis 210 secondes
  d'échange », a test NCLC table), never the real exam values, which live only in `packages/exam-specs`.

## Tags

| Tag | Meaning |
|---|---|
| `@mvp` `@v1.x` | release scope |
| `@diagnostic` `@oral` `@ecrit` `@paiement` `@auth` `@partage` `@conformite` `@calibration` `@progression` | area |
| `@specs` | area: exam specs loader, versioning and NCLC conversion |
| `@config` | area: environment and startup configuration |
| `@faible-connexion` | area: low or costly connectivity, data usage, offline use |
| `@ui` | also run as a browser scenario |
| `@py` | bound in Python (pytest-bdd), audio-ml service |
| `@mobile` | also run on the Android app (Maestro), from M9 |
| `@wip` | in progress, excluded from CI |
| `@contract` | hits a real provider sandbox; never in default CI |
| `@slow` | > 5 s; nightly |
| `@ia` | depends on AI behaviour; runs with fakes in CI, with real models in `pnpm eval` |

## Step definitions

- Location: `packages/test-support/src/steps/<area>.steps.ts`; shared World in `packages/test-support/src/world.ts`;
  parameter types in `src/support/parameter-types.ts` (parsers unit-tested in `src/parameters.ts`). Config and
  profiles (default, wip, ui) in `cucumber.mjs`.
- The World holds: clock (`FakeClock`, fixed to `2027-03-01T09:00:00+01:00` unless a step sets it), fakes,
  repositories, current candidate, last result.
- Parameter types: `{montant}` → `Money` ("2 500 FCFA"), `{nclc}` → `NclcLevel` ("NCLC 9"), `{plage}` → `NclcRange`,
  `{durée}` ("7 jours"), `{téléphone}` (E.164, or local format: CM 9 digits, CI 10 digits). `{montant}` takes its
  currency from the current candidate's country (« 2 500 FCFA » = XAF in CM, XOF in CI).
- Steps must be **reusable and unambiguous**; `pnpm test:bdd:check` (Cucumber dry run) and `pnpm test:bdd:py:check`
  find undefined and ambiguous steps.
- French keywords include the elision: in « Étant donné qu'Aïcha est connectée » the keyword is `Étant donné qu'` and
  the step text is `Aïcha est connectée`. Same for `Et qu'…`, `Mais qu'…`. Write step definitions without `qu'`.
- **Undefined-scenario baseline**: scenarios not implemented yet are listed in
  `packages/test-support/bdd-undefined-baseline.txt` (TypeScript) and `services/audio-ml/tests/bdd/undefined-baseline.txt`
  (Python). Both runners fail on an ambiguous, failing or pending step, on an undefined scenario that is not listed,
  on a listed scenario that is now defined (remove its line: the list only shrinks) and on stale entries. A new
  approved scenario is added to the baseline until someone implements it.
- Never assert on CSS or copy that may change, except legally required copy (non-affiliation, estimation labels)
  which is asserted exactly.

## AI behaviour in scenarios
AI outputs are non-deterministic. In BDD:
- Fakes return scripted outputs; scenarios verify **what the product does with them** (e.g. a recitation signal above
  threshold triggers a spontaneous follow-up and appears in feedback).
- The **quality** of real model outputs is verified by evals (docs/07), not by Cucumber. Quantitative fairness
  (accent gap ≤ 0.5/20) is an eval gate; scenarios only assert what the product controls (e.g. the grader never
  receives the candidate's country, city or accent).

## Definition of Ready (a story can enter automation when)
- Rules and examples exist; open questions answered
- Scenarios approved by the PO
- Exam facts involved are verified in `exam-specs`
- UX copy available (or explicitly delegated to Claude with the content guidelines)

## CI pipeline
`lint (eslint, ruff) → typecheck (tsc, pyright) → contracts:gen check (no diff) → unit (vitest, pytest)
→ bdd (cucumber, pytest-bdd) → e2e @ui → build`. Nightly: `@slow`, evals on the golden set, contract tests against
sandboxes (LiveKit, STT/TTS, aggregator), network-impairment voice test.

`e2e @ui` runs in its own job: `pnpm test:e2e` builds the web app, runs playwright-bdd in Chromium at 360 px with
Chrome DevTools' "Slow 3G" profile (2 s latency, ≈ 400 kbit/s, `apps/web/e2e/fixtures.ts`). A `@ui` scenario whose
browser steps are not written yet is generated as skipped and must be listed in `apps/web/e2e/undefined-baseline.txt`,
with the same rules as the Cucumber baseline (the list only shrinks).
