# 12 — Content guidelines (UI copy, notifications, AI feedback)

## Voice
« L'heure juste, avec le sourire. » Honest about the level, warm in tone, short sentences.
- **Tutoiement** in the product and marketing. The AI examiner uses **vouvoiement** during exam tasks (exam convention).
- Plain French understood across Cameroon, Côte d'Ivoire and Québec; avoid local slang except the brand word « tiguidou ».
- Concrete over vague: « Il te manque des connecteurs pour argumenter » beats « Améliore ta cohérence ».
- Celebrate effort and progress, never shame. Errors are information.

## Required copy (assert exactly in tests)
- Footer: « Tiguidou est un service indépendant de préparation. Non affilié à IRCC, France Éducation international ni à la CCI Paris Île-de-France. »
- Next to any score: « Estimation non officielle »
- Before the first recording: consent text (versioned in `packages/domain/config/consents/`).
- When the range is too wide: « Estimation trop incertaine »
- Comprehension diagnostic with no level reached: « En dessous de NCLC {n} »
- Skill not estimated yet: « Pas encore d'estimation »; uncertain skill on the dashboard: « À préciser »
- While the calibration is provisional: « Confiance : indicative » and a line saying the estimate is being calibrated
  (exact wording to write with the consent texts).

## Banned claims
The content check bans **claims about Tiguidou**, not single words. Banned phrases:
« officiel » / « officielle » when describing Tiguidou or our service, « certifié », « agréé », « partenaire
officiel », « garanti », « 100 % », « réussite assurée », « vrais sujets », « sujets de l'examen »; also any
immigration advice (« tu auras ta résidence permanente ») and the TCF/TEF logos.

**Allow-list** (always pass the check): the required labels above, i.e. « Estimation non officielle » and the
non-affiliation sentence. Descriptive mentions of the official exams (« ton résultat officiel », « l'examen
officiel ») are not claims about Tiguidou.

## French typography
- Narrow no-break space (U+202F) before `! ? ;` and inside « », no-break space (U+00A0) before `:`.
- Numbers: `2 500 FCFA` (no-break space as thousands separator), dates `1er mars 2027`, times `9 h 30`.
- On receipts and payment screens, add the ISO code in small type: « 2 500 FCFA (XAF) », « 2 500 FCFA (XOF) ».
- Dates and times are shown in the candidate's country zone (Africa/Douala, Africa/Abidjan).
- Typographic apostrophe ’ preferred in long copy; be consistent within a screen.
- Implement `formatMoney`, `formatDate`, `frenchTypography()` helpers in `packages/domain/format` and use them.

## Glossary for copy
NCLC (not "CLB" in French copy), « expression orale », « compréhension écrite », « tâche 2 », « pass 7 jours »,
« diagnostic gratuit », « examinateur IA », « relance ».

## Sample strings
- Diagnostic CTA: « Commence le diagnostic gratuit »
- Result: « Ton niveau estimé : NCLC 8–9 en expression orale. »
- Limiting skill: « C'est ton expression écrite qui te freine. On commence par là ? »
- Recitation: « Cette partie ressemblait à un texte appris par cœur. Entraîne-toi à répondre aux relances. »
- Pass active: « Ton pass 7 jours est actif jusqu'au 8 mars à 9 h 00. »
- Payment failed: « Le paiement n'a pas été confirmé. Si ton compte a été débité, ton pass s'activera dès la confirmation. Sinon, réessaie ou choisis un autre moyen. Référence : {ref} »
- Verdict card: « C'est tiguidou ! » only when the target is reached (lower bound of the range ≥ target); otherwise
  « En route vers NCLC {cible} », where {cible} is the candidate's target for that skill.
- Examiner recitation follow-up (vous, exam convention): « Vous avez parlé de votre quartier : qu'est-ce que vous y changeriez ? »
