---
name: TypeScript Source
description: 'Use when creating or modifying TypeScript application source. Covers strict typing, module boundaries, and dependency injection.'
applyTo: 'src/**/*.ts'
---

# TypeScript Source Rules

- Preserve strict ESM and include `.js` in relative import specifiers.
- Prefer `unknown` plus narrowing over `any`; use type-only imports where applicable.
- Keep domain code independent of Fastify, SQLite, environment variables, and process lifecycle.
- Inject nondeterministic dependencies instead of mocking globals.
- Avoid abstractions until they remove real duplication or enforce an existing boundary.
- Run the narrow test for the touched behavior, then `npm run typecheck`.
