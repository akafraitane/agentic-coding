# Compatibility

The demo is tested and documented primarily for GitHub Copilot in VS Code. Customization features
evolve independently across surfaces, so this table avoids claiming parity.

| Capability                          | VS Code                | Copilot CLI                      | GitHub.com coding agent                       |
| ----------------------------------- | ---------------------- | -------------------------------- | --------------------------------------------- |
| Repository instructions             | Primary target         | Supported; precedence may differ | Supported                                     |
| Scoped `.instructions.md`           | Primary target         | Verify current release           | Supported where documented                    |
| Custom agents                       | Primary target         | Supported by current CLI         | Standard fields supported                     |
| Agent subdelegation                 | Primary automatic path | Surface/version dependent        | Surface/version dependent                     |
| Ordered `model` agent fallback list | Primary target         | Verify names in current release  | Not a parity target                           |
| VS Code `handoffs` buttons          | VS Code 1.106+         | Not used by this demo            | Ignored/not supported                         |
| Prompt files                        | Primary target         | Use CLI prompt/agent equivalents | Not a parity target                           |
| Project Agent Skills                | Supported              | Supported                        | Surface/version dependent                     |
| Lifecycle hooks in this repository  | Primary preview target | Verify current CLI hook schema   | Different coding-agent hook surface may apply |
| `.vscode/mcp.json` OAuth            | VS Code 1.101+         | Configure CLI MCP separately     | Configure through supported GitHub surface    |
| Copilot setup workflow              | Not used locally       | Not used locally                 | Supported; job must be `copilot-setup-steps`  |

## Version Baseline

| Component                            | Baseline                         |
| ------------------------------------ | -------------------------------- |
| Node.js                              | 24.15.0                          |
| GitHub CLI skill management          | 2.90.0+; command remains preview |
| VS Code remote GitHub MCP with OAuth | 1.101+                           |
| VS Code handoffs                     | 1.106+                           |

Model availability depends on the user's Copilot subscription, organization policy, and enabled
models. This repository names OpenAI models explicitly and provides ordered fallbacks per agent.

## Runtime Note

`node:sqlite` is available without an enable flag in Node.js 24.15 and is classified as release
candidate stability. It is behind a repository interface so the demo does not expose that API as
an application-wide dependency.

## CLI Companion

GitHub CLI manages the project skills:

```powershell
gh skill list --agent github-copilot --scope project
./scripts/skills.ps1 -Action check
```

Copilot CLI can use project agents and skills according to its current release. It does not use the
VS Code handoff buttons; run roles explicitly or use its orchestration facilities. Consult current
CLI help before adapting hook or model settings.

## GitHub MCP

The committed MCP configuration relies on VS Code OAuth. Other clients might require a personal
access token or a different configuration shape. Never add a token directly to `.vscode/mcp.json`.
Use the client's secure input or environment-variable mechanism with least-privilege scopes.
