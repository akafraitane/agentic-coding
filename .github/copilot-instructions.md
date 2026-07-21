# Repository Instructions

## Purpose

This repository demonstrates token-efficient GitHub Copilot workflows on a small user
preferences API. Keep every repository artifact, code comment, commit suggestion, and generated
document in English.

## Source Of Truth

- This file is the only always-on repository instruction file.
- Do not add a root `AGENTS.md` with duplicate guidance. If portability requires `AGENTS.md`, move
  the shared rules instead of copying them.
- Load path-specific instructions only for files in their `applyTo` scope.
- Treat `.copilot-tracking/<task-id>/` as ephemeral handoff state. Never commit it.

## Stack And Commands

- Runtime: Node.js 24.15 or newer, ESM, npm.
- API: Fastify 5 with the official TypeBox provider.
- Persistence: built-in `node:sqlite`, isolated behind `PreferenceRepository`.
- Tests: Vitest and Fastify `inject()`; do not bind network ports in tests.
- Validation order: narrow test, `npm run typecheck`, `npm run lint`, then `npm run check`.
- Use `npm ci` in automation and never edit `package-lock.json` manually.

## Architecture Boundaries

- `src/domain/` contains framework-independent types and behavior.
- `src/persistence/` owns storage contracts and adapters. Routes depend on the interface, not a
  concrete database.
- `src/routes/` owns HTTP schemas and status codes. Define request and response validation at the
  route boundary.
- `src/app.ts` composes dependencies; `src/server.ts` is the process entry point.
- Inject clocks, repositories, and other nondeterministic dependencies for tests.

## Working Method

1. Start from the named file, failure, symbol, or nearest test.
2. Form one falsifiable local hypothesis before widening the search.
3. Read the smallest relevant range and cap initial discovery at two searches and eight files.
4. Make one coherent change, then run the narrowest executable check immediately.
5. Do not reread unchanged files or repeat discovery already recorded in the task plan.
6. Report command evidence, not unsupported confidence.

## Context Budget

- Pass subagents paths and acceptance criteria, not full file contents unless required.
- Prefer exact-path search, bounded results, and structured parsers over broad repository scans.
- Preprocess verbose logs with the `context-budget` skill before adding them to chat context.
- Worker summaries must contain only: files changed, checks run, result, and unresolved items.
- Store phase state on disk so a later phase can use a fresh context window.

## Security And Data

- Use prepared SQL statements for every user-controlled value.
- Keep SQLite extension loading disabled.
- Never log authorization headers, cookies, secrets, or complete preference payloads.
- Fixtures must use synthetic values only.
- Do not add authentication or production deployment behavior unless the task explicitly expands
  the demo scope.

## Maintenance Matrix

| Change                            | Also update or verify                                                              |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| Preference field or allowed value | Domain types, TypeBox schemas, SQLite constraints, route tests, API docs           |
| HTTP status or error shape        | Route response schema, error handler, tests, API docs                              |
| Repository contract               | Both adapters, persistence tests, app composition                                  |
| Runtime or dependency             | `package.json`, lockfile, `.nvmrc`, CI, Copilot setup workflow, compatibility docs |
| Agent or prompt                   | Handoffs, allowlists, customization validator, fleet docs                          |
| Skill or hook                     | Provenance metadata, validation scripts, skills or customization docs              |
| Project structure                 | This file, README architecture map, scoped instruction globs, CI paths             |

## Completion Gate

Do not claim completion when a relevant command failed, a background process is still running, or
the requested documentation is stale. Surface unrelated pre-existing failures without repairing
them unless they block the requested work.
