---
name: context-budget
description: 'Measure, filter, redact, and cap files or JSONL logs before adding them to an agent context. Use for large logs, noisy command output, context reduction, token estimates, bounded repository discovery, or the measure-context prompt.'
license: MIT
---

# Context Budget

Reduce context before reading it. Never load a large raw log merely to decide what to discard.

## Procedure

1. Identify the diagnostic question and the smallest fields needed to answer it.
2. Check input byte size before parsing. Stop if it exceeds the agreed budget.
3. Run [benchmark-context.mjs](./scripts/benchmark-context.mjs) with explicit retained fields.
4. Read the filtered output, not the original payload.
5. Report bytes, lines, heuristic token estimates, retained fields, and reduction percentage.
6. Label token counts as estimates. They are not provider billing measurements.

Default retained fields are request timing, route, status, and error summaries. Sensitive keys are
redacted even when explicitly retained.

Read [policy.md](./references/policy.md) only when choosing budgets, interpreting metrics, or
handling non-JSONL input.
