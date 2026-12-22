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
| **(a) Within-±1 NCLC** (release gate, golden set) | share of samples whose **point estimate** is within 1 NCLC of the label. Point estimate = the NCLC of the calibrated raw score (not the range midpoint) | ≥ **min(90 %, human inter-rater within-±1 agreement − 2 pts)** (oral and writing) |
| Exact NCLC | exact match | track; no regression > 3 pts |
| QWK | quadratic weighted kappa on 0–20 scores | ≥ 0.75 |
| MAE (0–20) | mean absolute error | ≤ 1.5 |
| Boundary accuracy at NCLC 9/10 | within-±0 on samples labelled 8–10 | track; the top of the scale matters most |
| Accent gap | max difference of mean error between accent groups | ≤ 0.5 point on 0–20 (eval gate only, not a BDD scenario) |
| Recitation F1 | on `recitation` set | ≥ 0.80 before the live hint ships |
| Recitation thresholds | `RECITATION_LIVE_THRESHOLD` (0.7) and `RECITATION_REPORT_THRESHOLD` (0.75) tuned on the `recitation` set: the report threshold favours precision (a false « Spontanéité » statement damages trust) | report each eval run |
| Schema validity | share of outputs valid at first try | ≥ 98 % |
| Cost & latency | tokens, p50/p95 latency | within budget in docs/03 |

**(b) Product target on verified official results** (not a release gate): share of verified results where the
official NCLC lies **inside the displayed range** (« dans la fourchette ») ≥ 85 %. Measured monthly (flywheel below).

Gate feasibility: a model cannot be more accurate than raters agree with each other, so gate (a) is capped at the
measured inter-rater within-±1 agreement minus 2 points, recomputed whenever the golden set grows.

## Calibration mapping
1. Final grading samples the grader 3 times; the domain takes the **median band per criterion**.
2. **Weighted mean** of the criterion bands (weights stored in the calibration file; equal weights at v0; criteria
   rated `null`, e.g. interaction on TCF T1/T3, are left out).
3. **One-dimensional isotonic mapping** weighted mean → raw score (0–20), fitted on the golden set.
4. Raw score → NCLC with the exam-spec table.

The mapping is keyed on the **grader** model (`AI_MODEL_GRADER`) and stored as versioned data in
`packages/ai/calibration/<prompt>@<model>.v<N>.json`, with the set size, fit date, metrics and weights.
Refit when the prompt or model changes; old versions stay available.
Confidence intervals come from cross-validated residuals: the displayed NCLC range covers ≥ 80 % of cases.

### v0: provisional mapping (M3 to M9, before rated data exists)
- Written by an FLE expert (bands → raw score table, equal weights), file flagged `"provisional": true`.
- While provisional: the displayed range always spans 2 levels, confidence is « indicative », and the report says
  the estimate is being calibrated. Accuracy claims are forbidden.
- Replaced by the first fitted mapping once the golden set reaches its starting size and the gates pass.
- Which two levels (PO decision, scenario to add with the grading feature): the level of the rounded raw score and
  the neighbouring level on the side the score is closer to within its band; a tie takes the level below
  (12 in a 12–13 band → NCLC 7–8). At the top or bottom row, the only neighbour. Below the table: « En dessous de
  NCLC n ».

### Consent
Only samples with an active `calibration_use` consent enter a fit. Revoking it excludes the data from the **next**
refits; mappings already fitted are aggregates and stay (TODO(verify) with the lawyer, docs/10).

## Where this lives
The eval runner, metrics (scikit-learn, scipy), isotonic calibration fitting and the accent-fairness analysis are
**Python** (`evals/`, sharing code with `services/audio-ml`). Fitting outputs a versioned JSON mapping
(`packages/ai/calibration/<prompt>@<model>.v<N>.json`, same name everywhere) that the TypeScript domain applies
deterministically.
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
3. Compare with the candidate's last mock estimates (within 30 days before the exam): is the official NCLC inside
   the displayed range (« dans la fourchette », metric b)?
4. Monthly: recompute metric (b) on verified results; once N ≥ 200 per skill, publish the **public calibration report**
   (method, N, in-range rate, within-±1, limits). Only then can we use the line « La première préparation TCF et TEF Canada qui publie la précision de ses notes. »
