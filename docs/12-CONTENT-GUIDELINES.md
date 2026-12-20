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

## Banned
« officiel », « certifié », « agréé » (about us), « garanti », « 100 % », « réussite assurée », « vrais sujets »,
« sujets de l'examen », any immigration advice (« tu auras ta résidence permanente »), the TCF/TEF logos.

## French typography
- Narrow no-break space (U+202F) before `! ? ;` and inside « », no-break space (U+00A0) before `:`.
- Numbers: `2 500 FCFA` (no-break space as thousands separator), dates `1er mars 2027`, times `9 h 30`.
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
- Payment failed: « Le paiement n'est pas passé. Aucun montant n'a été débité de notre côté. Réessaie ou choisis un autre moyen. »
- Verdict card: « C'est tiguidou ! » only when the target is reached; otherwise « En route vers NCLC 10 ».
