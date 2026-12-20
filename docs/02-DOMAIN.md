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
| Relance | `FollowUp` | An examiner question not predictable from the prompt; core of anti-recitation |
| Récitation | `Recitation` | Delivery of a memorised, non-adapted answer |
| Passation | `Attempt` | One run of a task or a full test by a candidate |
| Évaluation | `Evaluation` | Scores per criterion + estimated score + NCLC estimate + confidence |
| Note brute | `RawScore` | Score on the exam's scale (e.g. 0–20 for TCF EO/EE, 0–699 for TCF CO/CE) |
| Niveau NCLC | `NclcLevel` | Niveaux de compétence linguistique canadiens, 1–12 (English CLB equivalent) |
| Fourchette | `NclcRange` | Estimated interval, e.g. NCLC 8–9 |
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
# packages/exam-specs/tcf-canada.nclc.yaml
exam: TCF_CANADA
version: 2026-01            # bump when IRCC changes the table
source: "https://www.canada.ca/... language test equivalency charts"   # TODO(verify) exact URL
verified_on: null           # ISO date set by a human after checking; loader refuses null in production
skills:
  CO: [ { nclc: 10, min: TODO, max: 699 }, { nclc: 9, min: TODO, max: TODO } ]   # fill from the official chart
  CE: [ ... ]
  EE: [ ... ]   # 0–20 scale
  EO: [ ... ]
```

- The loader rejects a spec with `verified_on: null` when `NODE_ENV=production` (feature `exam-specs.feature`).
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
| Interaction (relances, reformulation, stratégies) | ✓ T2 | — |
| Fluency and intelligibility (not accent) | ✓ | — |
| Spontaneity / adaptation (anti-recitation signal) | ✓ | — |

## Domain invariants (tested)
- An Evaluation always carries: exam, skill, task, raw score estimate, NCLC estimate, NCLC range, confidence,
  model id, prompt version, exam-spec version.
- An NCLC range never spans more than 2 levels when shown as a number; otherwise we show a band (« niveau B2 environ »).
- A candidate can only start a paid task with an active Entitlement covering it at start time; a task in progress
  can finish even if the pass expires during it.
- A diagnostic result is never presented as an official result.
