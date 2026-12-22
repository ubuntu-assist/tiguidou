import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { NonAffiliationFooter } from "@tiguidou/ui";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Tiguidou", template: "%s · Tiguidou" },
  description:
    "Prépare ton TCF ou ton TEF Canada face à un examinateur IA, plutôt qu’en récitant des sujets par cœur.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#23206B" };

/** Mobile shell: header with the logo, the page, and the non-affiliation footer on every page (CLAUDE.md §6). */
export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="flex min-h-dvh flex-col">
        <header className="px-4 py-3">
          {/* A static SVG: next/image adds nothing here. */}
          <img src="/brand/tiguidou-logo-horizontal-primary.svg" alt="Tiguidou" width={137} height={28} />
        </header>
        <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-12">{children}</main>
        <NonAffiliationFooter />
      </body>
    </html>
  );
}
