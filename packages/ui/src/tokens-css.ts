import { colors, fonts, radius, spaceUnit } from "./tokens";

/** tokens.css: the --tg-* variables of docs/09 and a Tailwind v4 theme restricted to the brand palette. */
export function renderTokensCss(): string {
  const root = [
    ...Object.entries(colors).map(([name, value]) => `  --tg-${name}: ${value};`),
    `  --tg-font-display: ${fonts.display};`,
    `  --tg-font-text: ${fonts.text};`,
    ...Object.entries(radius).map(([name, value]) => `  --tg-radius-${name}: ${String(value)}px;`),
    `  --tg-space: ${String(spaceUnit)}px;`,
  ];
  const theme = [
    "  --color-*: initial;",
    ...Object.keys(colors).map((name) => `  --color-${name}: var(--tg-${name});`),
    "  --font-display: var(--tg-font-display);",
    "  --font-text: var(--tg-font-text);",
    ...Object.keys(radius).map((name) => `  --radius-${name}: var(--tg-radius-${name});`),
    "  --spacing: var(--tg-space);",
  ];
  return [
    "/* Generated from packages/ui/src/tokens.ts by `pnpm --filter @tiguidou/ui tokens:gen`. Do not edit. */",
    ":root {",
    ...root,
    "}",
    "",
    "@theme inline {",
    ...theme,
    "}",
    "",
  ].join("\n");
}
