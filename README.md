# Token-Efficient GitHub Copilot Fleet

This repository is an executable demonstration of GitHub Copilot customization and context-budget
practices. A small user-preferences API provides a real workload for custom agents, scoped
instructions, prompt files, skills, hooks, MCP, setup automation, and validation.

The primary experience targets GitHub Copilot in VS Code. Copilot CLI usage and surface-specific
limitations are documented separately.

## What It Demonstrates

- A five-role fleet: orchestrator, planner, implementer, reviewer, and documentation writer.
- Explicit model routing with prioritized fallbacks for every role.
- Automatic one-level subagent orchestration plus a manual VS Code handoff path.
- One always-on instruction source and five narrowly scoped instruction files.
- Progressive-disclosure skills, including three pinned upstream skills and one local skill.
- Deterministic hooks for command policy, customization validation, compaction, and verification.
- A read-only GitHub MCP configuration with bounded toolsets and OAuth authentication.
- Reproducible context measurements rather than unsupported token-saving promises.

## Quick Start

Prerequisites:

- Node.js 24.15 or newer
- npm 11 or newer
- GitHub CLI 2.90 or newer for skill lifecycle commands
- VS Code 1.106 or newer for the complete handoff demonstration

```powershell
nvm use 24.15.0
npm ci
npm run check
npm run benchmark:context
```

Start the API:

```powershell
npm run dev
```

The defaults are `127.0.0.1:3000` and `./data/preferences.sqlite`. Override them in the current
shell when needed:

```powershell
$env:PORT = '3100'
$env:DB_PATH = './data/demo.sqlite'
$env:LOG_LEVEL = 'debug'
npm run dev
```

In another terminal:

```powershell
curl.exe -X PUT http://127.0.0.1:3000/users/demo-user/preferences `
  -H "content-type: application/json" `
  -d '{"theme":"dark","language":"en","notifications":true}'

curl.exe http://127.0.0.1:3000/users/demo-user/preferences
```

## Run The Fleet

1. Open Copilot Chat in VS Code.
2. Type `/` and select **Run Fleet**.
3. Provide one objective with acceptance criteria, for example:

   > Add a `contentDensity` preference with `comfortable` and `compact` values. Update every
   > affected contract and prove the change with focused tests.

The orchestrator delegates through fresh worker contexts and stores compact phase artifacts under
`.copilot-tracking/<task-id>/`. That directory is ignored by Git and is the only cross-phase memory
used by the demo.

```mermaid
flowchart LR
  U[User objective] --> O[Fleet Orchestrator]
  O --> P[Planner: high effort]
  P -->|plan.md| I[Implementer: medium effort]
  I -->|result.md| R[Reviewer: high effort]
  R -->|PASS| D[Documentation Writer: low effort]
  R -->|REPAIR once| I
  D --> O
```

See [docs/agent-fleet.md](docs/agent-fleet.md) for automatic orchestration, manual handoffs, failure
gates, and context envelopes.

## Measured Context Reduction

The repository benchmark filters six synthetic Fastify request records before they enter an agent
context:

| Metric           |   Raw | Filtered |
| ---------------- | ----: | -------: |
| UTF-8 bytes      | 6,772 |    1,336 |
| Estimated tokens | 1,693 |      334 |
| Records retained |     6 |        6 |

Measured byte reduction: **80.27%**. Token counts use the deterministic heuristic
$\lceil\text{bytes}/4\rceil$ and are not provider tokenizer or billing values.

Reproduce the result with `npm run benchmark:context`. The evidence and upstream claim policy are
in [docs/token-efficiency.md](docs/token-efficiency.md).

## Architecture

```text
src/domain/          Framework-independent preference types and clock
src/persistence/     Repository contract, memory adapter, SQLite adapter
src/routes/          TypeBox request and response schemas plus HTTP behavior
src/app.ts           Dependency composition and error handling
src/server.ts        Process entry point and file-backed database setup
test/                API, persistence, hook, logging, and context-budget tests
.github/             Copilot instructions, agents, prompts, hooks, and workflows
.agents/skills/      Local and pinned upstream Agent Skills
scripts/             Customization validator, hook commands, and skill lifecycle
docs/                API and Copilot demonstration documentation
```

The built-in `node:sqlite` API is release-candidate stability in Node.js 24.15. It is deliberately
isolated behind `PreferenceRepository` so another persistence adapter can replace it without
changing routes or domain code.

## Documentation

| Guide                                                  | Purpose                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------ |
| [Capability map](docs/capability-map.md)               | Completions, chat, review, coding agent, CLI, and Spaces     |
| [API](docs/api.md)                                     | Endpoints, schemas, errors, and persistence behavior         |
| [Agent fleet](docs/agent-fleet.md)                     | Roles, orchestration, handoffs, artifacts, and repair gates  |
| [Token efficiency](docs/token-efficiency.md)           | Measurements, claims, techniques, and tradeoffs              |
| [Skills](docs/skills.md)                               | Pins, provenance, installation, update, and trust review     |
| [Customization catalog](docs/customization-catalog.md) | Instructions, prompts, skills, hooks, MCP, and setup steps   |
| [Compatibility](docs/compatibility.md)                 | VS Code, Copilot CLI, and GitHub.com differences             |
| [Demo scenarios](docs/demo-scenarios.md)               | Guided feature, review, documentation, and context exercises |

## Project Scope

This is a development-workflow demo, not a production preferences service. Authentication,
authorization, rate limiting, cloud deployment, and production database guidance are intentionally
excluded. The API listens on loopback by default.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing application or customization contracts.
Security issues belong in the private reporting path described in [SECURITY.md](SECURITY.md).

## License

The repository is licensed under the [MIT License](LICENSE.md). Vendored upstream skills retain their
own source metadata and are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
