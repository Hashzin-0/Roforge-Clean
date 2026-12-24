# Official Roblox documentation lookup patterns

## Engine reference

| Resource | URL |
| --- | --- |
| Class | `https://create.roblox.com/docs/reference/engine/classes/<ClassName>.md` |
| Datatype | `https://create.roblox.com/docs/reference/engine/datatypes/<TypeName>.md` |
| Enum | `https://create.roblox.com/docs/reference/engine/enums/<EnumName>.md` |
| Global | `https://create.roblox.com/docs/reference/engine/globals/<GlobalName>.md` |
| Library | `https://create.roblox.com/docs/reference/engine/libraries/<LibraryName>.md` |
| Index | `https://create.roblox.com/docs/reference/engine/llms.txt` |
| Deprecated APIs | `https://create.roblox.com/docs/reference/engine/deprecated.md` |

## Guides and other indexes

- Creator guide: `https://create.roblox.com/docs/<path>.md`
- Creator index: `https://create.roblox.com/docs/llms.txt`
- Cloud API: `https://create.roblox.com/docs/cloud/<path>.md`
- Performance guidance: `https://create.roblox.com/docs/performance-optimization/<path>.md`

URLs passed to the Studio MCP fetcher must end in `.md` or `llms.txt`. Prefer its `query` and `context_lines` fields for targeted retrieval, and use `return_full` only when the complete matching document is required.
