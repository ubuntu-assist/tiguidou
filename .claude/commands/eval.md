---
description: Run AI evals for a prompt version and report against the release gates
argument-hint: <prompt id, e.g. grader.oral.v2> [--compare <other id>]
---

Run the evals for $ARGUMENTS as described in docs/07-CALIBRATION-AND-EVALS.md.

1. Check the prompt file and its Zod schema exist; check required env vars (model ids, keys) without printing secrets.
2. Run `pnpm eval -- --prompt <id> [--compare <id>]` on the smoke set first; if healthy, on the full set.
3. Produce/refresh the report in evals/reports/, then summarise: each metric vs its gate (pass/fail), per-task
   breakdown, accent-fairness table, schema validity, cost and latency, and the 5 worst cases with a hypothesis.
4. Never change the default prompt version yourself; recommend, and wait for my decision.
