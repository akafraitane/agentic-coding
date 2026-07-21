---
name: Tests
description: 'Use when writing or updating Vitest tests for API, domain, persistence, logging, or context-budget behavior.'
applyTo: 'test/**/*.test.ts'
---

# Test Rules

- Test observable behavior and stable contracts, not private implementation details.
- Use Fastify `inject()` for HTTP tests and an in-memory repository by default.
- Inject a fixed clock for exact timestamp assertions.
- Use temporary directories only for explicit file-persistence tests and always clean them up.
- Include validation, not-found, failure, shutdown, redaction, and parameterization boundaries.
- Run the touched test file before the full suite.
