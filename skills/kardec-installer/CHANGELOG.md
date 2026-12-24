# Changelog

## 1.2.0 — 2026-12-09
- Added Bearer API-key authentication to all versioned API routes; missing or weak server configuration fails closed.
- Added bounded streaming JSON reads, strict file allowlists, Base64 binary triage and blocking of uninspected archives/images/binaries.
- Added secret redaction, line-level static findings, prompt-injection/active-content blocking and explicit human-consent remediation instructions.
- Added UI API rejection for documents containing images until malware scanning/re-encoding is available.
- Added per-route rate limits, bounded in-memory limiter storage and hardened catalog file downloads.


## 1.1.0 — 2026-12-09
- Replaced platform inference with an explicit `ide` parameter supplied by the calling LLM.
- Unified audit and optional native conversion behind POST `/api/v1/capabilities/install`.
- Preserved original file paths and contents when no IDE is supplied.
- Removed the standalone detect and install-plan routes.
- Clarified that the API returns prepared files and does not write to the local IDE filesystem.

## 1.0.0 — 2026-12-09
- Added platform-aware Skill and supported custom-agent conversion.
- Added read-only static audit, least-privilege defaults and non-destructive installation planning.
- Documented unsupported MCP/plugin and IDE adapters instead of guessing native formats.
