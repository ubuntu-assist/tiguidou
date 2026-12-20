# 01 — Product

## One-liner
**Prépare ton TCF ou ton TEF Canada face à un examinateur IA, plutôt qu'en récitant des sujets par cœur.**
Tagline: « Vise NCLC 10. Le reste, c'est tiguidou. »

## Problem (from the market research)
- The market is commoditised: banks of multiple-choice questions, lists of "sujets d'actualité" to memorise,
  and AI correction whose accuracy nobody measures.
- Candidates **recite** memorised answers at the oral. Examiners detect it and recitation can be graded very low
  (the research reports « A1 non atteint » cases). Candidates rarely get to practise *spontaneous* interaction.
- Candidates don't know their real level before paying the exam fee, so they sit it too early and pay twice.
- Payment friction: many candidates have no card; Mobile Money is the norm.
- High targets: Express Entry rewards NCLC 9–10, so feedback must be precise at the top of the scale.

## Users
| Persona | Situation | Needs |
|---|---|---|
| **Aïcha, 27, Douala** — primary | Bachelor's degree, works, targets Express Entry, has an Android phone with mobile data, pays with MTN MoMo or Orange Money | Know her real level, practise the oral without a tutor, fast precise feedback, pay small amounts |
| **Koffi, 34, Abidjan** | Already sat the TCF, got NCLC 7 at the oral, needs 9 | Understand *why*, target the weak criterion, many oral rehearsals |
| **Coach / partner centre** (later) | Runs prep classes | Assign tasks, see learners' progress, white-label "Centre partenaire" |

## Value proposition
1. **AI oral examiner** that interacts in real time, asks unexpected follow-ups and flags recitation.
2. **Calibrated writing correction**: inline corrections + NCLC estimate with a range, accuracy measured and published.
3. **Free NCLC diagnostic**: « Connais ton vrai NCLC avant de payer l'examen. »
4. **Micro-passes paid with Mobile Money** (e.g. pass 7 jours).
5. **Shareable verdict** for WhatsApp groups (« C'est tiguidou ! »), the main growth loop.
6. **Verified results flywheel**: users share their official results (with consent) → we measure and improve accuracy
   → we publish a calibration report → trust → growth.

## MVP scope (v1)
In:
- Free diagnostic → NCLC estimate per skill with range. Order: **CE → CO → EE → EO** (oral last).
  - CE and CO: original items in two stages: 8 items at B2, then 8 items at C1, B2 or B1 depending on the
    first-stage score (docs/02), see `features/diagnostic-comprehension.feature`
  - EE: one short written task
  - EO: one short oral task (task code `DIAG_EO`, voice consent required, graded by `grader.oral`)
- TCF Canada oral, tasks 1–3, with the AI examiner; full feedback report
- TCF Canada written, tasks 1–3, calibrated correction
- Passes via Mobile Money aggregator; entitlements
- Phone-number sign-in (OTP), French UI
- Verdict share card + WhatsApp share link
- Optional consents, retention purges and receipts (`consentements.feature`, `recus.feature`)
- Progress dashboard per skill (`features/progression.feature`)

Next (v1.x): Android app (Expo) for daily practice and low-connectivity use (ADR-0010, roadmap M9), TEF Canada
sections, comprehension practice packs (CE/CO) with original items, verified results upload, public calibration
report, coach/partner-centre accounts.

Out (for now): iOS app, other exams (TCF tout public, DELF), English tests, live human tutoring marketplace, visa or
immigration advice (never: we are not immigration consultants).

## Countries at launch
| Country | Currency | Phone | Time zone |
|---|---|---|---|
| Cameroon (CM) | XAF | +237, 9 digits | Africa/Douala |
| Côte d'Ivoire (CI) | XOF | +225, 10 digits | Africa/Abidjan |

The candidate's country sets the currency, the phone normalisation and the display time zone. Times are stored in UTC.

## Pricing hypotheses (to validate)
- Free tier = **the diagnostic only** (it already includes a short oral). Limited to one complete run per phone
  number per 30 days (enforced after account deletion through a salted phone hash, docs/10).
- **Pass 7 jours: 2 500 FCFA** (from the research). Other passes (e.g. 30 days) to define after the first cohorts.
- Prices are configuration, not code.

## Success metrics
| Metric | Target for the first 3 months (hypothesis) |
|---|---|
| Diagnostic completion rate | ≥ 55 % of starts |
| Diagnostic → paid pass | ≥ 6 % |
| Oral sessions per paying user per week | ≥ 3 |
| Share-card shares per completed diagnostic | ≥ 0.3 |
| Official NCLC inside the displayed range (« dans la fourchette », docs/07 metric b) | ≥ 85 %, measured on verified results |
| p50 examiner response latency at end of turn | ≤ 1.5 s |

## Channels
WhatsApp groups and statuses, TikTok (three pinned videos), YouTube oral walk-throughs, partner prep centres
(Douala, Yaoundé, Abidjan), LinkedIn for partners. See the brand kit.
