---
description: Turn an idea or story into reviewed French Gherkin scenarios (no code)
argument-hint: <story or behaviour, in any language>
---

Use the gherkin-author subagent to turn this into scenarios: $ARGUMENTS

Process:
1. Example mapping: list the business rules, concrete examples per rule, and open questions.
2. Write the scenarios in French Gherkin following docs/04 (declarative steps, `Règle:` blocks, real values,
   personas Aïcha/Koffi, tags). Put them in the most relevant existing feature file, or propose a new file name.
3. Check them against CLAUDE.md §5 (non-negotiable rules) and docs/02 (domain facts).
4. Show me the rules, the questions and the Gherkin. Do NOT implement anything and do not write to features/
   until I approve.
