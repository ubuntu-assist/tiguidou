---
description: Tell me what to build next according to the roadmap and the test suite
---

Read docs/11-ROADMAP.md, run `pnpm test:bdd -- --dry-run` and the full suite, and check `@wip` tags.
Report: current milestone, scenarios green / failing / undefined / @wip per feature file, blockers (open questions,
TODO(verify), Proposed ADRs), and recommend the single next scenario or task with the exact prompt to start it.
