# Contributing

Contributions should strengthen the repository as a focused GitHub Copilot workflow demonstration.
Keep all source, comments, documentation, issue text, and customization content in English.

## Setup

```powershell
nvm use 24.15.0
npm ci
npm run check
```

Use `npm ci`, not `npm install`, when verifying a pull request. Do not edit `package-lock.json`
manually.

## Working Method

1. Start from an issue, failing test, named file, or concrete behavior.
2. Keep one concern per pull request.
3. Follow the architecture and maintenance matrix in `.github/copilot-instructions.md`.
4. Make the smallest coherent change and run the narrowest test immediately.
5. Update documentation when a public contract, command, customization, or measured result changes.
6. Run the full finish gate before opening a pull request.

## Using The Fleet

For a complete task, invoke **Run Fleet** in VS Code. For a human-reviewed sequence, invoke **Plan
Only** and use the handoff buttons. Do not commit `.copilot-tracking/`; it contains ephemeral phase
artifacts.

The fleet does not replace contributor accountability. Review every plan, diff, command, remote
skill, and generated document before submission.

## Application Changes

- Domain code stays independent of Fastify and SQLite.
- Routes own HTTP schemas and error contracts.
- Persistence changes preserve prepared statements and both repository adapters.
- Tests use Fastify `inject()` and deterministic dependencies.
- Authentication and production deployment are outside the demo scope unless an accepted issue
  expands it.

## Customization Changes

- Keep one responsibility per agent, instruction, prompt, skill, or hook.
- Use exact `applyTo` globs and minimal tool lists.
- Keep skill references one level below `SKILL.md`.
- Never commit prompt transcripts, credentials, or complete user preference payloads.
- Update `docs/customization-catalog.md` and `docs/compatibility.md` when behavior or support changes.
- Run `npm run validate:customizations` after every customization edit.

## Third-Party Skills

Do not edit pinned upstream skill files. To propose an update:

1. Select a full 40-character upstream commit SHA.
2. Preview all files, especially executable scripts.
3. Run `./scripts/skills.ps1 -Action update -Pin <sha> -Force`.
4. Review the complete diff and update `THIRD_PARTY_NOTICES.md`.
5. Run `npm run check` and `./scripts/skills.ps1 -Action check`.

## Pull Requests

Describe the behavior change, affected contracts, validation evidence, documentation impact, and
remaining risks. Do not claim a token or cost reduction without a reproducible fixture and command.

The required local finish gate is:

```powershell
npm run check
./scripts/skills.ps1 -Action check
```

By contributing, you agree that your contribution is licensed under the repository's MIT License
and follows `CODE_OF_CONDUCT.md`.
