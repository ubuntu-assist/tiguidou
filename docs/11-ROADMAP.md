# 11 — Roadmap

Each milestone lists the feature files that define it. A milestone is done when its scenarios are green, the DoD
holds, and the PO has used it on a real Android phone on a mobile network.

| # | Milestone | Feature files | Stack introduced |
|---|---|---|---|
| M0 | Foundations | `exam-specs.feature`, `conformite.feature` (footer, labels, banned claims) | monorepo TS + Python, docker compose, CI, Cucumber + pytest-bdd harness, fakes, tokens, Sentry, PostHog |
| M1 | Phone sign-in | `auth-telephone.feature` | OTP provider adapter |
| M2 | Free diagnostic | `diagnostic.feature`, `diagnostic-comprehension.feature`, `progression.feature` | first push-to-talk oral (`DIAG_EO`, no LiveKit yet), v0 provisional calibration mapping, Langfuse tracing |
| M3 | Written correction | `correction-ecrite.feature` | Inngest grading workflow, Python eval runner, first eval report |
| M4 | Voice spike & benchmarks | (no feature) ADR-0003, ADR-0006 and ADR-0012 benchmarks | LiveKit Agents spike Node vs Python, STT/TTS accent benchmark, latency test from Douala/Abidjan, embeddings latency check, Claude first-token ≤ 550 ms check |
| M5 | AI oral examiner (TCF) | `examinateur-oral-tcf.feature`, `analyse-audio.feature`, `consentements.feature` | LiveKit Cloud, examiner-agent, R2 egress, audio-ml features, retention purges |
| M6 | Anti-recitation | `anti-recitation.feature` | pgvector templates, recitation signals; live hint only after the F1 gate |
| M7 | Passes & Mobile Money | `paiement-pass.feature`, `recus.feature` | aggregator adapter (ADR-0004), reconciliation workflow |
| M8 | Verdict & WhatsApp | `partage-verdict.feature` | share-card rendering, OG images — **end of MVP** |
| M9 | Android app (v1.x) | `@mobile` tags on oral, practice and `faible-connexion.feature` (`@v1.x`) | Expo app, LiveKit RN SDK, offline packs, push, Maestro |
| M10 | Verified results & calibration | `resultats-verifies.feature`, `calibration.feature` | review back-office, calibration refits |
| M11 | TEF Canada | new: `examinateur-oral-tef.feature`, `correction-ecrite-tef.feature` | spec YAML first |
| M12 | Public calibration report | new: `rapport-calibration.feature` | only when N ≥ 200 verified per skill |
| M13 | Partner centres | new: `centres-partenaires.feature` | coach accounts, cohorts |

## Pre-launch checklist
- [ ] Exam specs and NCLC tables verified (`verified_on` set)
- [ ] Eval gates passed for grader.oral and grader.writing (gate (a) = min(90 %, inter-rater − 2 pts)); accent-fairness report reviewed
- [ ] v0 provisional mapping reviewed by an FLE expert, or replaced by a fitted mapping
- [ ] Oral p50 latency ≤ 1.5 s from Douala and Abidjan on 4G; works on the impairment profile
- [ ] Legal review of privacy texts and terms
- [ ] Aggregator in production; reconciliation tested
- [ ] Load test: 200 concurrent oral rooms (agent worker autoscaling)
- [ ] @tiguidou handles reserved; non-affiliation line everywhere (web + app)
