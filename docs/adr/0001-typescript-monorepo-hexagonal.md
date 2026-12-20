# ADR-0001 — TypeScript monorepo with a hexagonal domain

- Status: Accepted
- Date: 2026-12-20

## Context
Small team, AI-assisted development (Claude Code), BDD as the main practice, web first (PWA) with a realtime voice service.

## Options considered
1. Separate repos per service (polyglot)
2. **Single TypeScript monorepo (pnpm + Turborepo), pure domain package, adapters around it**
3. Full-stack framework only (Next.js everything, logic in route handlers)

## Decision
Option 2. One language end to end, shared types between web, gateway and worker; the domain package is pure so
Cucumber scenarios run in milliseconds against fakes.

## Consequences
- ESLint boundary rules are mandatory.
- Native mobile apps later can reuse the domain package (React Native/Expo).
