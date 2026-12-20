# 07 — Calibration and evals

Our differentiator is **measured accuracy**. Nothing about accuracy is claimed publicly before it is measured.

## Golden sets (`evals/golden/`, data stored outside git; git holds manifests only)

| Set | Content | Size to start | Labels |
|---|---|---|---|
| `oral-tcf` | recordings + transcripts per task (T1–T3), consented | 150 (50/task), grow to 600 | 2 independent trained raters, criteria bands + 0–20 score; disagreements adjudicated |
| `writing-tcf` | texts per task | 150, grow to 600 | same |
| `recitation` | answers labelled memorised / spontaneous | 200 | 2 raters |
| `accent-fairness` | same scripts read/answered by speakers from CM, CI, SN, CD, FR, QC | 60 | used to test bias |
| `verified-results` | candidates' predictions vs their official results | grows with users | official report |

Raters: experienced FLE teachers, ideally with TCF/TEF examiner training. Inter-rater agreement is reported too:
a model cannot be "more accurate" than raters agree with each other.

## Metrics

| Metric | Definition | Gate to ship a prompt/model change |
|---|---|---|
| Within-±1 NCLC | share of samples where estimated NCLC is within 1 of the label | ≥ 90 % (oral and writing) |
| Exact NCLC | exact match | track; no regression > 3 pts |
| QWK | quadratic weighted kappa on 0–20 scores | ≥ 0.75 |
| MAE (0–20) | mean absolute error | ≤ 1.5 |
| Boundary accuracy at NCLC 9/10 | within-±0 on samples labelled 8–10 | track; the top of the scale matters most |
| Accent gap | max difference of mean error between accent groups | ≤ 0.5 point on 0–20 |
| Recitation F1 | on `recitation` set | ≥ 0.80 before the live hint ships |
| Schema validity | share of outputs valid at first try | ≥ 98 % |
| Cost & latency | tokens, p50/p95 latency | within budget in docs/03 |

## Calibration mapping
LLM criteria bands → raw score is a **learned monotonic mapping** (isotonic regression fitted on the golden set),
stored as versioned data in `packages/ai/calibration/<prompt>@<model>.json`. Refit when the prompt or model changes.
Confidence intervals come from cross-validated residuals: the displayed NCLC range covers ≥ 80 % of cases.

## Where this lives
The eval runner, metrics (scikit-learn, scipy), isotonic calibration fitting and the accent-fairness analysis are
**Python** (`evals/`, sharing code with `services/audio-ml`). Fitting outputs a versioned JSON mapping
(`packages/ai/calibration/<prompt>@<model>.v<N>.json`) that the TypeScript domain applies deterministically.
Langfuse stores production traces and datasets; eval runs are logged there with prompt and model versions.

## Running evals
```bash
pnpm eval -- --prompt grader.oral.v2 --set oral-tcf --compare grader.oral.v1
```
Output: `evals/reports/<date>-<prompt>.md` with all metrics, per-task breakdown, accent table, 10 worst cases.
A prompt PR must link its report. CI blocks merge if a gate fails (nightly for full sets, PR for a 30-sample smoke set).

## Verified results flywheel
1. After a candidate sits the real exam, we ask for their official results (photo/PDF) with an explicit
   `calibration_use` consent.
2. A human checks the document; scores are entered; document deleted after 30 days (keep extracted scores only).
3. Compare with the candidate's last mock estimates (within 30 days before the exam).
4. Monthly: recompute accuracy on verified results; once N ≥ 200 per skill, publish the **public calibration report**
   (method, N, within-±1, limits). Only then can we use the line « La première préparation TCF et TEF Canada qui publie la précision de ses notes. »
