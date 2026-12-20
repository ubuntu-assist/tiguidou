# 09 — Design system

Source of truth: the brand identity canvas « Tiguidou — Identité visuelle » and the asset kit
(`tiguidou-identite.zip`). Copy the SVG logos and icons into `packages/ui/assets/` and `apps/web/public/`.

## Tokens
Single source: `packages/ui/tokens.ts`, generating `tokens.css` + Tailwind config (web) and the NativeWind theme
(Expo app). Values:

```css
:root {
  /* colour */
  --tg-indigo: #23206B;        /* Encre indigo — primary text, primary surfaces */
  --tg-rose: #FF5C8A;          /* Rose aurore — accent, the verdict; never as text on light, never white text on it */
  --tg-rose-deep: #D6245E;     /* Rose profond — rose for text/links/buttons on light backgrounds */
  --tg-mint: #7FE0C2;          /* Menthe boréale — success, progress, small accents (≈5 %) */
  --tg-night: #12112E;         /* Nuit — dark surfaces */
  --tg-slate: #4A4A5E;         /* Ardoise — body text */
  --tg-paper: #FAF6EF;         /* Papier — light background */
  --tg-label: #6A6880;         /* labels on Papier (4.99:1) */
  --tg-line: #E7DECF;

  /* type */
  --tg-font-display: "Bricolage Grotesque", system-ui, sans-serif;
  --tg-font-text: "Atkinson Hyperlegible Next", Roboto, "Noto Sans", system-ui, "Segoe UI", Arial, sans-serif;

  /* radius & spacing */
  --tg-radius-sm: 8px; --tg-radius-md: 14px; --tg-radius-lg: 20px; --tg-radius-pill: 999px;
  --tg-space: 4px;             /* scale: 4, 8, 12, 16, 24, 32, 48, 64 */
}
```

Type scale: Titre 1 Bricolage Bold 36/1.05 (mobile 30), Titre 2 Bold 28/1.1, Titre 3 SemiBold 22/1.2,
Texte Atkinson Regular 16/1.55, Bouton Atkinson Bold 16, Étiquette Atkinson 13 uppercase +14 % tracking.
Fonts are SIL OFL: self-host subsets (Latin + Latin-1 Supplement + œ, ’, « », narrow no-break space).

## Contrast rules (tested with axe in `@ui` scenarios)
| Pair | Ratio | Use |
|---|---|---|
| Indigo on Papier | 13.1 | text |
| Papier on Nuit | 17.0 | text on dark |
| Mint on Nuit | 11.7 | highlights on dark |
| White on Rose profond | 4.9 | primary buttons |
| Indigo on Rose aurore | 4.8 | badges (« C'est tiguidou ! ») |
| White on Rose aurore | 2.9 ✗ | **forbidden** |
| Rose aurore on Papier | 2.7 ✗ | **forbidden for text** |

## Components (v1)
Button (primary Rose profond, secondary Indigo outline, ghost), Card, ProgressRing (mint), NclcBadge (shows range +
« Estimation non officielle »; states: normal, « Confiance : indicative » while provisional, « Estimation trop
incertaine » when the range is wider than 1 level), SkillBars (CO/CE/EO/EE with the limiting skill highlighted), Timer, MicButton
(states: idle, listening, examiner speaking, reconnecting), Waveform (the five "éclair" strokes animate with input level),
TranscriptBubble, CorrectionMark (inline underline + popover), PaymentMethodRadio (names only, no operator logos unless
licensed), Toast, Sheet (bottom sheet on mobile), EmptyState, NonAffiliationFooter, VerdictCard (1080×1080 and 1080×1920).

## Motif « Le Tissage »
Use as background on splash, verdict cards and empty states, never behind body text. Tiles in
`tiguidou-identite/motif/`. One rose stroke in seven: do not add more rose.

## Accessibility
- Minimum touch target 44×44 px; base font 16 px; supports text zoom to 200 %.
- Every audio interaction has a text alternative (live transcript) and a non-voice path where the exam allows
  (accessibility mode: extended timers, flagged as non-standard in reports).
- Respect `prefers-reduced-motion` (waveform becomes a level bar).
- `lang="fr"` on the document.
