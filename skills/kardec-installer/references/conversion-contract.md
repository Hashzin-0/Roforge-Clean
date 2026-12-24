# Roforge capability API contract

Base path: `/api/v1/capabilities`.

- GET `/platforms` returns platform IDs, official docs, verification date, supported artifact types and project/user roots. The caller must pass one of these IDs in the `ide` field; the API does not guess the IDE.
- POST `/install` is the unified entry point. It always audits the exact supplied files. When `ide` is present, it selects that adapter and converts the Skill/agent to the native layout/frontmatter. When `ide` is omitted, it returns the original file paths and contents unchanged, without conversion. Name and description are read from the source frontmatter when available, or may be supplied explicitly. Suspicious findings require `approveReviewFindings: true`; critical findings are blocked. Loss of source-only metadata requires `approveMetadataLoss: true`.
- POST `/audit` remains available for standalone read-only static triage.
- POST `/convert` remains available for standalone conversion when the caller explicitly wants that operation.
- The former POST `/detect` and POST `/install-plan` routes are removed.

Supported Skill adapters: Codex, Claude Code, VS Code/GitHub Copilot, Gemini CLI and OpenCode. Supported custom-agent adapters: Claude Code and VS Code/GitHub Copilot. Plugins and MCP servers do not have generic native install adapters in this version.

The `/install` endpoint returns a prepared package; it does not write to the local filesystem, run shell commands, install dependencies, make network calls or overwrite files. The calling LLM/IDE must perform local writes only after explicit user approval and conflict checks.

Limits: 80 files, 250 KB/file, 1.5 MB total. Paths must be relative and cannot traverse parent directories. Inputs are Zod-validated. The rate limiter is in-memory and is only a basic single-instance guard; production multi-instance deployments require shared storage.
