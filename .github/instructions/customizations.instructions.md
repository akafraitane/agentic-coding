---
name: Copilot Customizations
description: 'Use when authoring custom agents, prompts, instructions, skills, or hooks. Covers discovery, tool budgets, frontmatter, and context efficiency.'
applyTo: '.github/agents/**, .github/instructions/**, .github/prompts/**, .github/hooks/**, .agents/skills/**'
---

# Customization Rules

- Give every customization one responsibility and a keyword-rich discovery description.
- Grant only required tools. A parent orchestrator must still expose the ceiling required by its
  children, but its body must forbid direct use when it is a pure coordinator.
- Keep worker output structured and short. Pass file paths instead of embedding large content.
- Keep skill entry files short; move optional detail to one-level `references/` files.
- Do not use `applyTo: '**'` in scoped instruction files.
- Never commit secrets, prompt transcripts, or unreviewed executable code from a remote skill.
- Run `npm run validate:customizations` after every customization change.
