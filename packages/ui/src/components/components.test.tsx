import { NON_AFFILIATION_NOTICE } from "@tiguidou/domain";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "./Button";
import { Card } from "./Card";
import { NclcBadge } from "./NclcBadge";
import { NonAffiliationFooter } from "./NonAffiliationFooter";

describe("Button", () => {
  it("is a primary Rose profond button with a 44 px touch target by default", () => {
    const html = renderToStaticMarkup(<Button>Commencer</Button>);
    expect(html).toContain('type="button"');
    expect(html).toMatch(/class="[^"]*\bmin-h-11\b[^"]*\bbg-rose-deep\b[^"]*\btext-white\b/);
    expect(html).toContain(">Commencer</button>");
  });

  it("has secondary and ghost variants, never white on Rose aurore", () => {
    expect(renderToStaticMarkup(<Button variant="secondary">x</Button>)).toContain("border-indigo");
    expect(renderToStaticMarkup(<Button variant="ghost">x</Button>)).toContain("hover:underline");
    for (const variant of ["primary", "secondary", "ghost"] as const) {
      expect(renderToStaticMarkup(<Button variant={variant}>x</Button>)).not.toMatch(/\bbg-rose(?![\w-])/);
    }
  });
});

describe("Card", () => {
  it("wraps its content", () => {
    expect(renderToStaticMarkup(<Card>contenu</Card>)).toMatch(
      /^<section class="[^"]*rounded-lg[^"]*">contenu<\/section>$/,
    );
  });
});

describe("NclcBadge", () => {
  it("shows the range with the estimate label and the confidence", () => {
    const html = renderToStaticMarkup(
      <NclcBadge
        report={{
          level: { kind: "range", text: "NCLC 8–9" },
          estimateLabel: "Estimation non officielle",
          confidence: "moyenne",
        }}
      />,
    );
    expect(html).toContain("NCLC 8–9");
    expect(html).toContain("Estimation non officielle · Confiance\u00A0: moyenne");
  });

  it("shows « Estimation trop incertaine » as text, not as a big number", () => {
    const html = renderToStaticMarkup(
      <NclcBadge
        report={{
          level: { kind: "too_uncertain", text: "Estimation trop incertaine" },
          estimateLabel: "Estimation non officielle",
          confidence: "faible",
        }}
      />,
    );
    expect(html).toContain("Estimation trop incertaine");
    expect(html).not.toContain("text-3xl");
  });
});

describe("NonAffiliationFooter", () => {
  it("shows the non-affiliation notice exactly", () => {
    const html = renderToStaticMarkup(<NonAffiliationFooter />);
    expect(html).toMatch(/^<footer/);
    expect(html).toContain(`>${NON_AFFILIATION_NOTICE}</p>`);
  });
});
