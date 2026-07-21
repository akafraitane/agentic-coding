# Copilot Customization Catalog

This repository demonstrates each customization primitive where it has a concrete role. More
configuration is not automatically better: every always-loaded rule and exposed tool consumes
attention.

For editor completions, chat modes, GitHub code review, coding agent, CLI, and Spaces, see the
[GitHub Copilot capability map](capability-map.md).

## Catalog

| Primitive               | Location                                    | Loading model                   | Demonstration                                             |
| ----------------------- | ------------------------------------------- | ------------------------------- | --------------------------------------------------------- |
| Repository instructions | `.github/copilot-instructions.md`           | Always on                       | Stack, boundaries, workflow, security, maintenance matrix |
| Scoped instructions     | `.github/instructions/*.instructions.md`    | Matching edits                  | TypeScript, persistence, tests, docs, customizations      |
| Custom agents           | `.github/agents/*.agent.md`                 | Selected or delegated           | Five-role fleet and tool boundaries                       |
| Prompt files            | `.github/prompts/*.prompt.md`               | User invokes `/` action         | Full fleet, plan, review, context measurement             |
| Agent Skills            | `.agents/skills/*/SKILL.md`                 | Discovered on demand            | Context filtering plus pinned upstream workflows          |
| Hooks                   | `.github/hooks/lifecycle.json`              | Lifecycle events                | Policy, validation, compaction, verification              |
| MCP                     | `.vscode/mcp.json`                          | Explicit server/tool enablement | Read-only GitHub context with bounded toolsets            |
| Setup steps             | `.github/workflows/copilot-setup-steps.yml` | Coding-agent environment        | Node and dependency setup                                 |
| CI                      | `.github/workflows/ci.yml`                  | Push and pull request           | Application and customization quality gate                |

## Instructions

The repository intentionally has no root `AGENTS.md`. Maintaining the same guidance in both files
would load duplicate context and create drift. Teams needing the portable `AGENTS.md` convention
should move shared rules there and reduce `.github/copilot-instructions.md` to a pointer or remove
it according to the target surface's precedence rules.

Scoped instructions use precise `applyTo` globs. The customization validator rejects `**` and
`**/*` in these files.

## Agents And Prompts

Agents define persistent roles, tool ceilings, ordered OpenAI model fallbacks, and delegation
rules. Prompt files are single-purpose entry points; they reference agents rather than duplicate
role instructions.

`agent: agent` in `measure-context.prompt.md` refers to the built-in VS Code agent mode. The other
prompt files target custom agent display names.

## Skills

The local `context-budget` skill keeps its entry file short and moves optional policy into one
reference. Pinned upstream skills preserve GitHub CLI provenance metadata. See
[skills.md](skills.md) for lifecycle and supply-chain controls.

## Hooks

| Event         | Behavior                                            | Success output |
| ------------- | --------------------------------------------------- | -------------- |
| `PreToolUse`  | Deny destructive Git and filesystem commands        | Silent         |
| `PostToolUse` | Validate customization edits                        | Silent         |
| `PreCompact`  | Write timestamp and Git HEAD only                   | Silent         |
| `Stop`        | Require a passing receipt only when a marker exists | Silent         |

Hook scripts parse JSON input and use short timeouts. They do not persist prompts, tool input,
secrets, or source contents. Hooks are enforcement; instructions are guidance.

## MCP

`.vscode/mcp.json` uses the official remote GitHub MCP endpoint in read-only mode and limits
toolsets to repositories, issues, and pull requests. VS Code 1.101 or newer performs OAuth on first
use. No token is stored in the repository.

MCP adds external context and tool schemas to the session. Keep servers and toolsets disabled when
the task does not need them.

## Validation

```powershell
npm run validate:customizations
```

The validator checks structured YAML/JSON, required discovery descriptions, skill names, narrow
globs, unique agents, subagent allowlists, handoff targets, prompt targets, reasoning-effort values,
relative links, hook commands, workflow YAML, and duplicate always-on guidance.
