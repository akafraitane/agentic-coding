# Security Policy

## Supported Version

This demonstration is maintained on the `main` branch. It is not a production service and does not
receive versioned security backports.

## Report A Vulnerability

Use GitHub's private vulnerability reporting for this repository. Do not open a public issue for a
suspected vulnerability, leaked credential, or exploit path.

Include:

- Affected file and behavior
- Reproduction steps using synthetic data
- Impact and required preconditions
- Suggested mitigation, if known

Do not include real credentials, personal data, authorization headers, cookies, or production logs.

## Security Boundaries

- The API intentionally has no authentication and listens on loopback by default.
- SQLite is a local demonstration adapter, not a production database recommendation.
- Extension loading remains disabled and request values use prepared statement parameters.
- Logs redact sensitive headers and complete preference payloads.
- Remote Agent Skills are not verified or sandboxed by GitHub; review and pin them before use.
- MCP is configured read-only with bounded toolsets. OAuth grants still follow the signed-in user's
  repository access.

If a credential is committed, revoke it immediately, remove it from history using an approved
procedure, and report the incident privately.
