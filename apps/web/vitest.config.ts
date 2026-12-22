import { defineConfig } from "vitest/config";

// Unit tests only: .features-gen/ holds the generated playwright-bdd specs (pnpm test:e2e).
export default defineConfig({ test: { include: ["src/**/*.test.{ts,tsx}"], passWithNoTests: true } });
