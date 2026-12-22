# 02 — Domain: exams, NCLC and the ubiquitous language

> **Every fact in this file that drives scoring must be verified against the official sources and stored in
> `packages/exam-specs/*.yaml` with `source` and `verified_on`.** Values below marked `TODO(verify)` are a
> starting point from general knowledge, not a reference. Official sources:
> - IRCC — language test equivalency charts (NCLC/CLB): canada.ca, "Language test equivalency charts"
> - France Éducation international — TCF Canada candidate handbook and sample tests
> - CCI Paris Île-de-France (Le français des affaires) — TEF Canada handbook

## Glossary (use these words in code, Gherkin and UI)

| Term (FR) | Code name | Meaning |
|---|---|---|
| Candidat | `Candidate` | The learner. Addressed with « tu » in the UI |
| Examen visé | `TargetExam` | `TCF_CANADA` or `TEF_CANADA` |
| Épreuve / compétence | `Skill` | `CO` compréhension orale, `CE` compréhension écrite, `EO` expression orale, `EE` expression écrite |
| Tâche (TCF) / Section (TEF) | `Task` | A part of a productive test, e.g. TCF EO tâche 2 |
| Consigne | `Prompt` (domain) | The task statement shown/said to the candidate |
| Examinateur IA | `Examiner` | The AI agent running an oral task |
| Correcteur | `Grader` | The AI grading a written or oral production (criteria only, never the NCLC) |
| Relance | `FollowUp` | An examiner question not predictable from the prompt; core of anti-recitation |
| Récitation | `Recitation` | Delivery of a memorised, non-adapted answer |
| Passation | `Attempt` | One run of a task or a full test by a candidate |
| Évaluation | `Evaluation` | Scores per criterion + estimated score + NCLC estimate + confidence |
| Note brute | `RawScore` | Score on the exam's scale (e.g. 0–20 for TCF EO/EE, 0–699 for TCF CO/CE) |
| Niveau NCLC | `NclcLevel` | Niveaux de compétence linguistique canadiens, 1–12 (English CLB equivalent) |
| Fourchette | `NclcRange` | Estimated interval, e.g. NCLC 8–9 |
| Objectif | `SkillTarget` | Target NCLC per skill; defaults to the candidate's overall `target_nclc` |
| Compétence limitante | `LimitingSkill` | The skill with the lowest range (rule below) |
| Correspondance de calibration | `CalibrationMapping` | Versioned mapping criterion bands → raw score (docs/07); `provisional` until fitted on rated data |
| Diagnostic | `Diagnostic` | Free short assessment producing an estimate per skill |
| Pass | `Pass` | Paid time-boxed access (e.g. 7 days) |
| Droit d'accès | `Entitlement` | What a pass unlocks, valid from/to |
| Verdict | `Verdict` | Shareable summary card of an evaluation |
| Résultat vérifié | `VerifiedResult` | Official score report uploaded by a candidate, with consent |

## TCF Canada — format (TODO(verify) all values)

| Skill | Format | Duration | Score scale |
|---|---|---|---|
| CO | 39 multiple-choice questions | 35 min | 0–699 |
| CE | 39 multiple-choice questions | 60 min | 0–699 |
| EE | 3 tasks | 60 min total | 0–20 |
| EO | 3 tasks, face-to-face with an examiner | about 12 min | 0–20 |

EE tasks (TODO(verify) word ranges):
1. Short message (e.g. invitation, information) — about 60–120 words
2. Article/blog/letter recounting an experience — about 120–150 words
3. Compare two points of view on a topic, then give one's opinion — about 120–180 words

EO tasks (TODO(verify) timings):
1. **Entretien dirigé** — no preparation, about 2 min: the examiner asks about the candidate (life, work, plans).
2. **Exercice en interaction** — about 2 min preparation, about 5 min 30: the candidate must obtain information
   in a role-play (e.g. ask questions to organise an activity). The examiner plays the other party.
   TODO(verify): whether the 5 min 30 **includes** the 2 min of preparation. The ~12 min total suggests it does
   (2 min preparation + 3 min 30 exchange). Scenarios use neutral test values from a test spec, never these values.
3. **Expression d'un point de vue** — no preparation, about 4 min 30: give and defend an opinion on a question.

## TEF Canada — format (TODO(verify) all values)

| Skill | Format | Duration |
|---|---|---|
| CE | multiple-choice questions | 60 min |
| CO | multiple-choice questions | 40 min |
| EE | Section A: continue a news story (min. ~80 words); Section B: argue an opinion (min. ~200 words) | 60 min |
| EO | Section A: obtain information (phone/role-play, ~5 min); Section B: convince someone (~10 min) | ~15 min |

TEF scores are reported per skill on the exam's own scale and converted to NCLC with IRCC tables.

## NCLC conversion

- Conversion **raw score → NCLC** is a table per exam and per skill, published by IRCC. It **changes over time**
  (IRCC has revised it), so it is versioned data:

```yaml
# packages/exam-specs/specs/tcf-canada.2026-01.yaml
exam: TCF_CANADA
version: "2026-01"          # a new file per IRCC change; never edit a published version
effective_from: 2026-01-15  # TODO(verify) date from which IRCC applies this table
source: "https://www.canada.ca/... language test equivalency charts"   # TODO(verify) exact URL
verified_on: null           # ISO date set by a human after checking; loader refuses null in production
skills:
  CO:
    score_max: 699
    nclc: [ { nclc: 10, min: TODO, max: 699 }, { nclc: 9, min: TODO, max: TODO } ]   # fill from the official chart
  CE: { score_max: 699, nclc: [ ... ] }
  EE: { score_max: 20, nclc: [ ... ] }
  EO: { score_max: 20, nclc: [ ... ] }
```

- The loader rejects a spec with `verified_on: null` in the `production` **and** `staging` environments
  (`APP_ENV`), listing every unverified spec; in `local`/`test` it loads with a warning (feature
  `exam-specs.feature`). An unknown or missing `APP_ENV` refuses to start (feature `configuration.feature`).
- **Version in effect:** an attempt uses the latest spec of its exam whose `effective_from` ≤ the attempt's start
  date (calendar dates compared in UTC). In `local`/`test` unverified specs count; in `staging`/`production` they
  never load. No spec in effect → the attempt is refused. Two versions of the same exam with the same
  `effective_from` are a load error naming both. The attempt keeps its `spec_version`; its evaluation is
  converted with that version's table, even if a newer version applies by the time grading ends.
- **Table checks at load (every environment):** `score_max` is required for each skill of a spec file (only the
  test-table steps of a scenario may infer it); bounds are integers with min ≤ max inside `0..score_max`; an NCLC
  level appears once per skill; the rows cover every integer score from the lowest `min` to `score_max` with no gap
  and no overlap (the highest row reaches `score_max`; a score below the lowest `min` is « sous NCLC n »).
- **Conversion:** the calibrated raw score is rounded to the nearest integer (half up: 13,5 → 14), then looked up;
  official scores are integers, so the lookup is exact. A score outside `0..score_max` is a domain error.
- Scenarios never use the real values: they give a test spec or test table inside the scenario.

## CEFR ↔ NCLC mapping (comprehension diagnostic only)

The comprehension diagnostic estimates a CEFR level, then converts it to an NCLC range with a mapping stored in
exam-specs, versioned and verified like the NCLC tables:

```yaml
# packages/exam-specs/cefr-nclc.yaml
version: 2026-01
source: TODO(verify) official source for the CEFR ↔ NCLC correspondence
verified_on: null
levels:
  B2: { nclc_min: TODO, nclc_max: TODO }   # TODO(verify) every row
```
It is **not** used to display levels: displayed levels are always NCLC (or « Estimation trop incertaine »).

## Comprehension diagnostic rules (values are configuration, docs/03)
- Stage 1: 8 reviewed items at **B2**. Routing to stage 2 (8 items): ≥ 6/8 → **C1**; 4–5/8 → **B2**; ≤ 3/8 → **B1**.
- Estimate = the highest CEFR level with **≥ 70 %** correct over all items of that level, **and** every lower level
  that was tested also ≥ 70 %; then converted with the CEFR ↔ NCLC mapping. Every tested level from the bottom must
  pass: C1 ≥ 70 % with B2 < 70 % gives « En dessous de NCLC {n} ». Routing can't produce that case, so it has no
  scenario; it is covered by a domain unit test.
- No level reaches 70 %: « En dessous de NCLC {n} », where n = the lower bound of the NCLC range of the lowest tested
  level, plus a suggested starting exercise.
- Express Entry: points depend on the NCLC of **each** of the four skills; the weakest skill often limits the result.
  Tiguidou always shows the four levels separately and highlights the limiting one.

## Assessment criteria (productive skills)

Official grids are not public in full detail. We use CEFR-aligned criteria, mapped to the exam scale, and
calibrate them against human-graded samples (docs/07):

| Criterion | EO | EE |
|---|---|---|
| Task achievement (réalisation de la tâche) | ✓ | ✓ |
| Coherence and cohesion (connecteurs, organisation) | ✓ | ✓ |
| Lexical range and accuracy | ✓ | ✓ |
| Grammatical control | ✓ | ✓ |
| Register and format (registre, genre du texte) | — | ✓ |
| Interaction (relances, reformulation, stratégies) | ✓ TCF tâche 2 only (`null` on T1/T3) | — |
| Fluency and intelligibility (not accent) | ✓ | — |
| Spontaneity / adaptation (anti-recitation signal) | ✓ (the only criterion recitation affects) | — |

Writing therefore has **5 criteria**, TCF oral tâche 2 has 7, tâches 1 and 3 have 6.

## Domain invariants (tested)
- An Evaluation always carries: exam, skill, task, raw score estimate, NCLC estimate, NCLC range, confidence,
  model id, prompt version, calibration version (and whether it is provisional), exam-spec version.
- A numeric NCLC range is shown only if `max − min ≤ 1` (8–9 shown, 7–9 too wide). Otherwise the UI shows
  « Estimation trop incertaine » and offers to redo the task. No CEFR band is ever displayed.
- While the calibration mapping is **provisional** (v0, docs/07): the range always spans 2 levels, confidence is
  « indicative », and the report says the estimate is being calibrated.
- Limiting skill (deterministic), chosen **among skills with a valid estimate**: the lowest range, compared by lower
  bound, then by upper bound; ties broken in the order EO, EE, CO, CE. The suggested exercise comes from a config
  table keyed on the limiting skill and the **lower bound** of its range (skill × NCLC → task code).
- Skills whose estimate is « Estimation trop incertaine » are listed first as « À préciser », with an offer to redo
  the task; they are never the limiting skill.
- A skill with no estimate shows « Pas encore d'estimation » and offers that skill's part of the diagnostic; if the
  free diagnostic was used in the last 30 days, it offers that skill's practice task instead (with the pass offer if
  the candidate has no active pass).
- Target reached = lower bound of the range ≥ the skill's target (NCLC 8–9 with target 9 = not reached).
  « Estimation trop incertaine » counts as not reached.
- A candidate can only start a paid task with an active Entitlement covering it at start time; a task in progress
  can finish even if the pass expires during it.
- A diagnostic result is never presented as an official result.
