# ADR-0002 — BDD tooling: Cucumber.js + playwright-bdd, French Gherkin

- Status: Accepted
- Date: 2026-12-20

## Context
The product owner and future coaches read French; specifications must be readable by them and executable.

## Decision
- Gherkin in French (`# language: fr`) in `/features`, the single source of truth.
- `@cucumber/cucumber` (TypeScript via `tsx`) for domain/API scenarios against fakes.
- `playwright-bdd` for `@ui` scenarios, generating Playwright tests from the same feature files.
- Vitest for unit tests.

## Consequences
- Step definitions are shared conventions (docs/04); ambiguous steps fail CI (`--dry-run` check).
- AI quality is out of Cucumber's scope; it is handled by evals (docs/07).
