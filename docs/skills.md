# Agent Skills

Agent Skills provide on-demand workflows with progressive disclosure. GitHub Copilot can consider
the `name` and `description` for discovery, load `SKILL.md` when relevant, and read referenced
resources only when needed.

## Installed Skills

| Skill                        | Source                   | Pin               | Purpose                                           |
| ---------------------------- | ------------------------ | ----------------- | ------------------------------------------------- |
| `context-budget`             | This repository          | Local             | Filter, redact, cap, and measure context payloads |
| `steno-mode`                 | `github/awesome-copilot` | `ecf0f5a9...ed8a` | Opt-in compressed expert responses                |
| `acquire-codebase-knowledge` | `github/awesome-copilot` | `ecf0f5a9...ed8a` | Explicit repository-level onboarding and mapping  |
| `agent-supply-chain`         | `github/awesome-copilot` | `ecf0f5a9...ed8a` | Integrity and provenance review patterns          |

The complete upstream commit is
`ecf0f5a9f4b014d2e0f5e3c1cec55b4e7792ed8a`.

GitHub CLI injects these fields into each installed upstream `SKILL.md`:

- `metadata.github-repo`
- `metadata.github-ref`
- `metadata.github-pinned`
- `metadata.github-tree-sha`
- `metadata.github-path`

The three tree SHAs are recorded in the installed files and differ because each identifies its own
skill subtree.

`.agents/skills/INTEGRITY.json` also records a SHA-256 digest for every vendored file. This detects
local modification even when GitHub source metadata still points to the original tree.

## Verify The Installation

GitHub CLI 2.90 or newer is required.

```powershell
./scripts/skills.ps1 -Action check
```

The check action validates local metadata, all recorded SHA-256 digests, and a read-only upstream
update check. Pinned skills are expected to be skipped by `gh skill update`.

## Install On A Fresh Clone

`npm ci` does not install Agent Skills because they are committed project assets. If they are
removed intentionally, restore them with:

```powershell
./scripts/skills.ps1 -Action install
```

The script:

1. Requires GitHub CLI 2.90 or newer.
2. Uses an exact `skills/<name>` upstream path.
3. Previews the skill without an interactive file picker.
4. Installs to `.agents/skills/` at project scope for GitHub Copilot.
5. Pins the immutable commit SHA.
6. Refuses to overwrite an existing unexpected copy.

Equivalent command shape:

```powershell
gh skill install github/awesome-copilot skills/steno-mode `
  --agent github-copilot `
  --scope project `
  --pin ecf0f5a9f4b014d2e0f5e3c1cec55b4e7792ed8a
```

## Deliberate Updates

Choose and review a new full commit SHA, then run:

```powershell
./scripts/skills.ps1 -Action update -Pin <40-character-sha> -Force
npm run validate:customizations
npm run check
```

`-Force` is required because an update replaces reviewed third-party content. The script previews
every source first. Repository formatting excludes pinned skill folders so local tooling does not
silently modify them.

## Trust Review

Before adding or updating a skill:

1. Confirm the canonical source and license.
2. Pin a full commit SHA, not a mutable branch.
3. Preview `SKILL.md` and every bundled executable.
4. Look for prompt injection, secret access, destructive commands, network calls, and broad file
   reads.
5. Verify resource links stay within the skill folder unless explicitly justified.
6. Do not execute bundled scripts merely because installation succeeded.
7. Record source, pin, license, and local modifications in `THIRD_PARTY_NOTICES.md`.

GitHub CLI warns that skills are not verified by GitHub. Pinning and source metadata improve
reproducibility; they do not sandbox a skill or prove it is safe.
