---
name: Persistence
description: 'Use when changing repository contracts, SQLite schemas, prepared statements, or storage adapters for user preferences.'
applyTo: 'src/persistence/**/*.ts'
---

# Persistence Rules

- Keep callers dependent on `PreferenceRepository`, never directly on `DatabaseSync`.
- Bind every user-controlled value through prepared-statement parameters.
- Keep schema constraints aligned with domain and HTTP schema values.
- Do not enable SQLite extension loading or interpolate identifiers from request data.
- Make `close()` idempotent and test file-backed persistence separately from in-memory tests.
- Update both adapters whenever the repository contract changes.
