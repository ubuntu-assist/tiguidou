# ADR-0001 — TypeScript monorepo with a hexagonal domain

- Status: Accepted — amended by ADR-0006 (LiveKit Agents worker) and ADR-0007 (Python audio-ml service)
- Date: 2026-12-20

## Context
Small team, AI-assisted development (Claude Code), BDD as the main practice, web first (PWA) with a realtime voice
service.

## Options considered
1. Separate repos per service (polyglot)
2. **Single TypeScript monorepo (pnpm + Turborepo), pure domain package, adapters around it**
3. Full-stack framework only (Next.js everything, logic in route handlers)

## Decision
Option 2. TypeScript for the whole product, with shared types between web, the LiveKit Agents worker (ADR-0006) and
the workflows; the domain package is pure so Cucumber scenarios run in milliseconds against fakes. Audio analysis,
statistics and calibration fitting are the exception: they live in a Python service behind ports (ADR-0007).

## Consequences
- ESLint boundary rules are mandatory.
- Native mobile apps later can reuse the domain package (React Native/Expo).
