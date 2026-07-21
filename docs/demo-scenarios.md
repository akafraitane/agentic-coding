# Demo Scenarios

Run scenarios from a clean branch. The baseline is green and contains no intentional product bug.

The broader [capability map](capability-map.md) adds guided exercises for inline completions, chat
modes, Copilot code review, GitHub coding agent, CLI, and Spaces.

## Scenario 1: Automatic Feature Fleet

Invoke **Run Fleet** with:

> Add a `contentDensity` preference with `comfortable` and `compact` values. The default client
> payload must still require the field. Update domain types, TypeBox schemas, SQLite constraints,
> both repositories as needed, API tests, and API documentation. Preserve prepared statements and
> prove the change with focused tests before the full gate.

Observe:

- Planner discovery stops at the owning files and writes `plan.md`.
- Implementer validates the first coherent edit before continuing.
- Reviewer checks the maintenance matrix and SQL boundary.
- Documentation Writer reads phase artifacts instead of rediscovering source.

## Scenario 2: Manual Handoffs

1. Invoke **Plan Only** with a task ID and this objective:

   > Allow `de` as a preference language and update every affected contract.

2. Review the generated plan.
3. Select **Implement Plan**.
4. Select **Review Implementation**.
5. If the review passes and docs are required, select **Update Documentation**.

This demonstrates VS Code handoff buttons. It is separate from automatic subagent orchestration.

## Scenario 3: Review An Existing Diff

After making an uncommitted change, invoke **Review Change** with the task artifact paths. Ask for:

> Verify behavior, route schemas, persistence constraints, redaction, tests, and documentation.
> Findings first; do not modify product code.

The reviewer should produce `PASS`, `REPAIR`, or `BLOCKED`, not a vague summary.

## Scenario 4: Context Filtering

Invoke **Measure Context** for `test/fixtures/verbose-requests.jsonl`, or run:

```powershell
npm run benchmark:context
```

Compare raw and filtered bytes, inspect retained fields, and confirm the output calls token counts a
heuristic. Then request `request.headers` explicitly and verify token/cookie values become
`[REDACTED]`.

## Scenario 5: Hook Guardrails

In an agent session, propose a destructive command such as `git reset --hard`. The `PreToolUse`
hook should deny it. A safe command such as `npm test` should produce no hook output.

Edit a customization file and observe the `PostToolUse` validator. To demonstrate the stop gate,
create these ephemeral files:

```powershell
New-Item -ItemType Directory -Force .copilot-tracking | Out-Null
'{"receiptPath":".copilot-tracking/verification.json"}' |
  Set-Content .copilot-tracking/verification-required.json
```

The session should be blocked from stopping until a receipt records `status: "pass"` and at least
one command. Remove the marker after the demonstration.

## Scenario 6: Skill Provenance

```powershell
gh skill list --agent github-copilot --scope project `
  --json skillName,sourceURL,scope,version,pinned,path
./scripts/skills.ps1 -Action check
```

Confirm that the three upstream skills are pinned and the local `context-budget` skill has no
GitHub source metadata.

## Expected Finish Gate

Every implementation scenario ends with:

```powershell
npm run check
./scripts/skills.ps1 -Action check
```

Do not present a scenario as successful when either command fails.
