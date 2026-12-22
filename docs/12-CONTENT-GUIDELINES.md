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
- Before the first recording: consent text, versioned in `packages/domain/src/consents/` (current: `voice_recording.v1`):
  « Ta voix sera enregistrée pour évaluer ton oral. Elle est traitée par nos prestataires techniques pour la
  transcription et l'évaluation. L'enregistrement est conservé 90 jours, puis supprimé. Tu peux en demander la
  suppression à tout moment dans tes paramètres. » Buttons « J'accepte » / « Pas maintenant ».
  TODO(verify), launch-blocking: add « Elle ne sert jamais à entraîner les modèles d'autres entreprises. » (as a new
  text version) only once every chosen provider (Anthropic, STT, TTS, LiveKit, storage) contractually does not train
  on our data; each vendor ADR must confirm it.
  An accepted consent persists until revoked; a refusal applies only to the current attempt (asked again at the next
  oral start). Declining offers the written and comprehension exercises.
- When the range is too wide: « Estimation trop incertaine »
- Comprehension diagnostic with no level reached: « En dessous de NCLC {n} »
- Skill not estimated yet: « Pas encore d'estimation »; uncertain skill on the dashboard: « À préciser »
- While the calibration is provisional: « Confiance : indicative » and the line « Cette estimation est en cours de
  calibration : elle s'affinera à mesure que nous la comparerons à des résultats officiels. »
- Confidence labels: « indicative », « faible », « moyenne », « élevée ». A one-level range is shown as « NCLC 8 ».

## Banned claims
The content check bans **claims about Tiguidou**, not single words. Banned phrases:
« officiel » / « officielle » when describing Tiguidou or our service, « certifié », « agréé », « partenaire
officiel », « garanti », « 100 % », « réussite assurée », « vrais sujets », « sujets de l'examen »; also any
immigration advice (« tu auras ta résidence permanente ») and the TCF/TEF logos.

**How the check matches** (`packages/domain/src/content/`): case- and accent-insensitive, any kind of space, all word
forms (« officiellement », « garantie », « garantir », « certifiée »…). Immigration advice is a phrase list in
configuration (`packages/config`); a phrase list cannot catch every paraphrase, so published copy also gets human
review. The check runs on candidate-facing copy and on AI feedback before it is shown.

**Allow-list** (whole phrases, always pass): « Estimation non officielle », the non-affiliation sentence, « aucune
garantie de résultat » and « sans garantie de résultat » (terms, FAQ), and the descriptive « résultat officiel »,
« résultats officiels », « examen officiel ». Not « score officiel ». Any other honest use of a banned word is
rephrased. An allowed phrase does not protect a banned one elsewhere in the same text.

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

## Sign-in copy (auth-telephone.feature)
- Invalid number: « Ce numéro n'est pas valide. » Other country: « Tiguidou est disponible au Cameroun et en Côte d'Ivoire pour l'instant. »
- Code message (SIM-swap aware), same wording on both channels: « Ton code Tiguidou : {code}. Il expire dans {expiry} minutes. Ne le partage avec personne, y compris quelqu'un qui dit travailler pour Tiguidou. »
  - **SMS:** GSM 7-bit characters only and ≤ 160 characters (one SMS): plain spaces, no « ê » or other characters
    outside the GSM alphabet, which would switch to UCS-2 (70 characters per segment) and triple the cost.
  - **WhatsApp:** docs/12 typography (no-break space before « : »).
- Wrong code: « Code incorrect. Il te reste {n} essais. » (« 1 essai »). Expired: « Ce code a expiré. Demande un nouveau code. »
  Used, replaced or never requested: « Ce code n'est plus valable. Demande un nouveau code. »
- Lockout: « Trop d'essais. Réessaie dans {m} minutes. » (real remaining minutes, rounded up; « 1 minute »)
- Per-phone limit: « Tu as demandé trop de codes. Tu pourras en redemander un à {heure}. »
  Per-connection limit: « Trop de demandes depuis cette connexion. Réessaie un peu plus tard. »
- WhatsApp delivery failed: button « Recevoir le code par SMS » (never sent automatically).
  SMS delivery failed: « Le code n'a pas pu être envoyé. Réessaie un peu plus tard. »
- Onboarding: « Où vis-tu ? » with the country of the phone number preselected (it sets currency and time zone).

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
