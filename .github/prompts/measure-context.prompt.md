---
name: Measure Context
description: 'Measure and reduce a file or JSONL context payload using the repository context-budget skill.'
argument-hint: 'Input path and fields that must be retained'
agent: agent
tools: [read, execute]
---

Use the `context-budget` skill. Measure the input before and after filtering, retain the requested
fields, and label token counts as heuristic estimates rather than provider billing data.
