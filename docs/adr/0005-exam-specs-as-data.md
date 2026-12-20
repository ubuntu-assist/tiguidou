# ADR-0005 — Exam formats and NCLC tables as versioned data

- Status: Accepted
- Date: 2026-12-20

## Context
Exam formats and IRCC conversion tables change over time; errors there make every score wrong.

## Decision
`packages/exam-specs/*.yaml` hold durations, task definitions, word ranges, score scales and NCLC tables, each with
`version`, `source` URL and `verified_on`. A Zod schema validates them at load; production and staging refuse
unverified specs. The CEFR ↔ NCLC mapping used by the comprehension diagnostic follows the same rules.
Every Evaluation stores the spec version it used.

## Consequences
- Updating a table = PR with a new version + human verification; old evaluations stay interpretable.
- Scenarios in `exam-specs.feature` guard the loader behaviour.
