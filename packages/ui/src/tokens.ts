/**
 * Design tokens: the single source (docs/09). `pnpm --filter @tiguidou/ui tokens:gen` writes tokens.css (CSS
 * variables + the Tailwind theme); the NativeWind theme will be generated from here too (M9).
 */
export const colors = {
  /** Encre indigo: primary text, primary surfaces. */
  indigo: "#23206B",
  /** Rose aurore: accent, the verdict. Never as text on light, never white text on it. */
  rose: "#FF5C8A",
  /** Rose profond: rose for text, links and buttons on light backgrounds. */
  "rose-deep": "#D6245E",
  /** Menthe boréale: success, progress, small accents (≈ 5 %). */
  mint: "#7FE0C2",
  /** Nuit: dark surfaces. */
  night: "#12112E",
  /** Ardoise: body text. */
  slate: "#4A4A5E",
  /** Papier: light background. */
  paper: "#FAF6EF",
  /** Labels on Papier (4.99:1). */
  label: "#6A6880",
  line: "#E7DECF",
  white: "#FFFFFF",
} as const;

export type ColorName = keyof typeof colors;

export const fonts = {
  display: '"Bricolage Grotesque", system-ui, sans-serif',
  text: '"Atkinson Hyperlegible Next", Roboto, "Noto Sans", system-ui, "Segoe UI", Arial, sans-serif',
} as const;

/** Radii in px. */
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

/** Spacing unit in px; the scale is 4, 8, 12, 16, 24, 32, 48, 64 (Tailwind: p-1 … p-16). */
export const spaceUnit = 4;

/** Minimum touch target (docs/09 § Accessibility). */
export const touchTarget = 44;
