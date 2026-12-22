import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { colors, type ColorName } from "./tokens";
import { renderTokensCss } from "./tokens-css";

/** WCAG 2 contrast ratio between two #RRGGBB colours. */
function contrast(a: ColorName, b: ColorName): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [light, dark] = [luminance(colors[a]), luminance(colors[b])].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

describe("tokens", () => {
  it.each([
    ["indigo", "paper", 13],
    ["paper", "night", 16.9],
    ["mint", "night", 11.6],
    ["white", "rose-deep", 4.5],
    ["indigo", "rose", 4.5],
    ["label", "paper", 4.9],
    ["slate", "paper", 4.5],
  ] as const)("%s on %s reaches %d:1 (docs/09)", (foreground, background, minimum) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(minimum);
  });

  it.each([
    ["white", "rose"],
    ["rose", "paper"],
  ] as const)("%s on %s stays below 4.5:1, so it is forbidden for text", (foreground, background) => {
    expect(contrast(foreground, background)).toBeLessThan(4.5);
  });

  it("tokens.css is generated from tokens.ts (run `pnpm --filter @tiguidou/ui tokens:gen`)", () => {
    const file = readFileSync(fileURLToPath(new URL("../tokens.css", import.meta.url)), "utf8");
    expect(file).toBe(renderTokensCss());
  });
});
