---
name: roblox-docs
description: Verify Roblox engine APIs, datatypes, enums, Creator Hub workflows, Cloud APIs, and performance guidance against official Roblox documentation. Use for Roblox API lookup, Luau signature checks, deprecated API checks, implementation questions, or any Roblox fact that may have changed; do not guess unstable API details.
---

# Roblox Documentation

## Canonical guidance

Before answering or implementing, invoke the Roblox Studio MCP `skill` tool with `skill_name: "rbx-docs-search"` and follow the returned Roblox-authored instructions. Treat that result as canonical for URL patterns and lookup behavior.

If the MCP skill cannot be retrieved, read [references/lookup-patterns.md](references/lookup-patterns.md) and continue with official Roblox sources only.

## Workflow

1. Identify whether the need is an Engine API reference, Creator guide, Cloud API, or performance guide.
2. Use the Roblox Studio MCP `http_get` tool. Prefer a narrow `query` for large pages or when checking several candidates.
3. When the exact page is unknown, query the relevant `llms.txt` index before guessing a class, enum, datatype, or guide path.
4. Fetch the full matching page when implementation depends on surrounding constraints or examples.
5. Follow linked requirement pages; do not stop at a page that delegates important rules elsewhere.
6. Cross-check deprecated APIs when the requested symbol is old or suspicious.
7. Cite the official Roblox page near every material API or workflow claim.

## Boundaries

- Use only official `create.roblox.com` documentation through the allowlisted MCP fetcher. If that fetcher is unavailable, use an official-domain web fallback.
- Never infer method signatures, security contexts, enum members, defaults, or deprecation state from memory when a lookup is possible.
- Distinguish verified documentation from an inference about how it applies to the current place.
- Documentation lookup is read-only; do not modify Studio or repository files unless the user also asks for implementation.
