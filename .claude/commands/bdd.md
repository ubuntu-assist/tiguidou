---
description: Implement a feature file with the full BDD cycle, one scenario at a time
argument-hint: <path to .feature file> [scenario name]
---

Implement $ARGUMENTS using the BDD workflow in docs/04-BDD-WORKFLOW.md.

1. Read CLAUDE.md, the feature file, and the docs it touches (domain, architecture, payments, AI…).
2. **Review the specification** before coding: list missing edge cases, ambiguous steps, or rules that conflict with
   the docs. If there are any, propose new/changed scenarios (use the gherkin-author subagent) and STOP for my
   approval. Never edit approved scenarios on your own.
3. Run `pnpm test:bdd:check` (or `pnpm test:bdd:py:check` for `@py`) and list the undefined steps of the file. Reuse existing steps when the meaning matches.
4. For each scenario, in file order:
   a. tag it `@wip`, run it, confirm it fails for the right reason (show the failure);
   b. write thin step definitions calling use cases/API (no business logic in steps);
   c. drop to unit tests (Vitest) for domain rules: failing test → minimal code → green;
   d. make the scenario green with the minimum code; refactor with everything green;
   e. remove `@wip`, then remove the scenario from its undefined baseline by rewriting it with the check
      command's update flag: `pnpm test:bdd:check -- --update-baseline` (TypeScript) or
      `pnpm test:bdd:py:check --bdd-update-baseline` (`@py`). Check the diff removes only the scenarios you made
      green (a scenario with an examples table has one entry);
   f. run the full suite (`pnpm test:unit && pnpm test:bdd && pnpm test:bdd:py`), lint, typecheck. The runners fail
      while a green scenario is still listed in a baseline;
   g. commit the code, the steps and the baseline change together: `feat(<area>): <scenario name>`.
5. External services only through ports and fakes. If a port is missing a method, add it to the domain port and the fake.
6. After the last scenario: check the Definition of Done (CLAUDE.md §7), summarise what was built, what is left `@wip`,
   and any new TODO(verify).
