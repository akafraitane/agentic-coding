# GitHub Copilot Capability Map

GitHub Copilot changes continuously and feature availability depends on product plan, organization
policy, editor, and release channel. This map covers the major software-development surfaces and
shows how to exercise each one with this repository. It does not claim that every preview feature
is available to every account.

## Editor Assistance

| Capability            | Demo in this repository                                                          | Evidence or artifact                                               |
| --------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Inline completions    | Add a new preference type in `src/domain/preferences.ts` and inspect suggestions | Strict types and neighboring patterns constrain completion context |
| Next edit suggestions | Rename a preference field through domain, route schema, persistence, and tests   | Maintenance matrix predicts the next affected files                |
| Inline chat           | Ask for an explanation or focused edit on one selected function                  | Scoped TypeScript instructions apply to source edits               |
| Chat Ask mode         | Ask how `PreferenceRepository` isolates `node:sqlite`                            | Architecture and API documentation provide grounding               |
| Chat Edit mode        | Request a bounded multi-file value addition                                      | Path instructions and validation commands constrain edits          |
| Plan mode             | Plan a new preference without implementation                                     | **Plan Only** prompt and Planner agent                             |
| Agent mode            | Run tools and implement a complete task                                          | **Run Fleet** prompt and Fleet Orchestrator                        |

Suggested completion exercise:

1. Add `export const dateFormats = ...` beside the existing domain constants.
2. Pause after the identifier and inspect whether completion follows the tuple/type pattern.
3. Accept only suggestions that preserve the maintenance matrix and strict TypeScript rules.
4. Revert the exercise when done.

## Repository Customization

| Capability                 | Implementation                                                      |
| -------------------------- | ------------------------------------------------------------------- |
| Repository instructions    | `.github/copilot-instructions.md`                                   |
| Path-specific instructions | `.github/instructions/*.instructions.md`                            |
| Prompt files               | `.github/prompts/*.prompt.md`                                       |
| Custom agents              | `.github/agents/*.agent.md`                                         |
| Subagents                  | One-level Fleet Orchestrator delegation                             |
| Handoffs                   | Planner to Implementer to Reviewer to Documentation Writer          |
| OpenAI model routing       | Ordered role-specific `model` lists with GPT fallbacks              |
| Agent Skills               | `.agents/skills/` with progressive references and pinned provenance |
| Hooks                      | `.github/hooks/lifecycle.json` with tested Node scripts             |
| MCP                        | Read-only remote GitHub server with bounded toolsets                |
| Coding-agent setup         | `.github/workflows/copilot-setup-steps.yml`                         |

## GitHub Collaboration

| Capability                | Guided scenario                                                                   | Limitation                                                                     |
| ------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Copilot code review       | Open a PR using the repository template and request Copilot review                | Requires code review access and repository policy enablement                   |
| Coding agent              | Open a focused issue from a template and assign it to Copilot                     | Availability and model choice depend on GitHub plan/policy                     |
| PR summaries              | Ask Copilot to summarize the resulting PR and compare against validation receipts | Summary quality depends on complete PR context                                 |
| Issue-to-code workflow    | Use acceptance criteria from `feature_request.yml` as the coding-agent task       | Keep tasks bounded; this fleet's VS Code handoffs are not a GitHub.com feature |
| Commit message generation | Stage one coherent change and generate a message from the diff                    | Review generated text before committing; this demo never auto-commits          |

Coding-agent exercise:

1. Create a feature issue requesting `de` as an allowed language.
2. Include the maintenance-matrix paths and `npm run check` as acceptance criteria.
3. Assign the issue to Copilot if enabled.
4. Review the generated PR with the repository template and Copilot code review.
5. Compare the PR evidence with the local Fleet Reviewer output for the same task.

## Copilot CLI

The repository's agents and project skills can be inspected from Copilot CLI according to the
installed CLI release. GitHub CLI manages skill installation; GitHub Copilot CLI runs agentic
workflows. They are separate commands.

Useful GitHub CLI checks:

```powershell
gh skill list --agent github-copilot --scope project
./scripts/skills.ps1 -Action check
```

Use Copilot CLI help for current agent, skill, MCP, and effort-level syntax. The VS Code handoff
buttons are not part of the CLI path.

## Shared Context And Spaces

Copilot Spaces can provide curated repository and documentation context outside this committed
configuration. A useful Space for this demo would contain:

- `README.md`
- `.github/copilot-instructions.md`
- `docs/agent-fleet.md`
- `docs/token-efficiency.md`
- An approved product decision record

Do not add every repository file to a Space. Curate stable, high-signal sources and remove stale
documents. Space membership and access are managed outside this repository, so the demo documents
the practice rather than provisioning a Space.

## Security And Governance

| Control                        | Demonstration                                                           |
| ------------------------------ | ----------------------------------------------------------------------- |
| Least tool privilege           | Focused worker tool lists and one parent permission ceiling             |
| Human review                   | Manual handoffs, one repair loop, PR template, no auto-commit           |
| Destructive command protection | `PreToolUse` hook denial                                                |
| Deterministic quality gate     | `npm run check` and CI on Windows/Linux                                 |
| External tool minimization     | One read-only MCP server with three toolsets                            |
| Skill supply chain             | Full commit pins, GitHub metadata, SHA-256 manifest, deliberate updates |
| Data minimization              | Synthetic fixtures, logger redaction, context preprocessing             |
| Evidence calibration           | Measured, upstream-claimed, and unmeasured labels                       |

## Not Provisioned

The repository does not provision Copilot licenses, organization policies, Copilot Spaces, GitHub
Advanced Security, model access, or cloud resources. Those controls require account-level decisions
and cannot be safely encoded as a universally runnable repository demo.
