---
description: Pre-commit review of the current changes against the project rules
---

Use the bdd-reviewer subagent to review the uncommitted changes (`git diff` and new files).

Check and report, with file:line references:
- Behaviour without a scenario or test; steps containing business logic; imperative/UI-coupled steps
- `.feature` files modified without approval
- Domain importing SDKs or infrastructure; hard-coded exam rules, prices, model ids
- Money as floats, phones not E.164, missing idempotency on payment/webhook paths
- Missing « Estimation non officielle » next to scores, missing non-affiliation footer, banned words (docs/12)
- Personal data sent to AI providers or logs; audio retention or consent bypass
- Unvalidated LLM output, prompt changed without new version/eval
- French typography in user-facing copy
- Python service making product decisions instead of returning signals; stale `packages/contracts` client
- Workflow side effects outside `step.run`; LiveKit tokens not short-lived/room-scoped; untraced LLM calls
Then run `pnpm lint && pnpm typecheck && pnpm test:all` (TS + Python) and give a verdict: ready to commit, or the
list of must-fix items.
