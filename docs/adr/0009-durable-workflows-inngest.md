# ADR-0009 — Durable workflows with Inngest

- Status: Accepted
- Date: 2026-12-20

## Context
Grading (features → recitation → LLM ×3 → calibration → report), payment reconciliation, verified-result review and
retention purges are multi-step, call flaky external services, and must never be lost or run twice.

## Options
1. BullMQ on Redis: flexible, but retries, step state and visibility are ours to build and operate.
2. **Inngest**: event-driven durable functions, per-step retries and memoization, schedules, local dev server, managed.
3. Temporal: the most powerful, but heavier to operate and learn for a small team.

## Decision
Inngest. Every side effect inside `step.run`; steps idempotent; events typed in `packages/domain/events.ts`.
Migrate to Temporal only if workflow complexity or volume requires it (ports keep this possible).

## Consequences
Tests call function handlers with a recording fake `step`. Local dev uses the Inngest dev server in docker compose.
