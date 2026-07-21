# Agent Fleet

The fleet uses one coordinator and four workers. It is intentionally smaller than general-purpose
agent teams because every role, handoff, and context envelope has an inference and maintenance
cost.

## Automatic Workflow

The Fleet Orchestrator invokes workers with the `agent` tool. Worker agents have `agents: []`, so
the nesting depth is exactly one. Workers remain visible in the agent picker for the manual teaching
path; the orchestrator is the recommended entry point for a complete task.

```mermaid
sequenceDiagram
  actor User
  participant O as Orchestrator
  participant P as Planner
  participant I as Implementer
  participant R as Reviewer
  participant D as Documentation Writer

  User->>O: Objective + acceptance criteria
  O->>P: Task ID + constraints
  P-->>O: plan.md path
  O->>I: Task ID + plan path
  I-->>O: result.md path
  O->>R: Plan + result paths
  alt Review passes
    R-->>O: PASS + review.md
  else Repair required
    R-->>O: REPAIR + findings
    O->>I: One bounded repair
    I-->>O: Updated result.md
    O->>R: Verify once more
  end
  opt Documentation required
    O->>D: Artifact paths + docs paths
    D-->>O: docs.md path
  end
  O-->>User: Evidence summary
```

The orchestrator's frontmatter exposes the permission ceiling needed by children, but its body
forbids direct code reads, edits, and terminal work. This keeps its context focused on sequencing
and evidence.

## File-Based Handoffs

Each task uses `.copilot-tracking/<task-id>/`:

| Artifact    | Owner                | Required content                                           |
| ----------- | -------------------- | ---------------------------------------------------------- |
| `plan.md`   | Planner              | Objective, evidence, edits, criteria, context paths, risks |
| `result.md` | Implementer          | Files changed, commands, criteria status, deviations       |
| `review.md` | Reviewer             | Findings, command evidence, verdict, docs requirement      |
| `docs.md`   | Documentation Writer | Documentation changes, verification, unresolved facts      |

Workers receive paths rather than copied artifact contents. A later context can resume by reading
only the current artifact and referenced files. Tracking files are ephemeral and ignored by Git.

## Manual Handoff Workflow

VS Code 1.106 or newer can show `handoffs` buttons after an agent response. Start with the **Plan
Only** prompt, inspect the plan, select **Implement Plan**, then continue through **Review
Implementation** and **Update Documentation**.

Handoffs are a guided UI workflow. They are not the automatic chaining mechanism and are currently
not portable to GitHub.com. The automatic path always uses the Fleet Orchestrator.

## Budgets And Gates

- Planner: two broad searches and eight files before writing a plan.
- Context envelope: at most 12 paths, each with a one-line purpose.
- Raw log passed inline: at most 8 KiB; larger logs become filtered artifacts.
- Repair loop: one implementation repair and one reviewer rerun.
- Completion: command receipts and files on disk, never a worker's unsupported claim.
- Escalation: conflicting requirements, missing tools, out-of-scope access, or a second failed review.

## Why Not More Agents

Additional roles are justified only when they own a distinct risk or tool boundary. Splitting every
file into a separate worker increases prompt repetition, orchestration overhead, and integration
work. This fleet separates reasoning-heavy decisions from routine execution without turning the
demo into an agent-management product.
