# Runtime loading and batch utilities

The upstream library's runtime examples are conceptual only. Do not copy its `InsertService:LoadAsset` wrapper or dictionary batch loop.

## Development-time versus runtime work

Use Studio asset search/insertion during development to review and normalize models. Runtime code should normally reference approved project-owned content and prebuilt instances, not fetch arbitrary marketplace models.

Before implementing a runtime loader, verify the current API and destination permissions with `$roblox-docs`. Keep server authority and an explicit allowlist for every content ID.

## Content ID normalization

- Store catalog IDs as strings.
- Normalize the `rbxassetid://` prefix in one module, not at every call site.
- Reject empty values, non-decimal IDs, and keys absent from the approved catalog.
- Preserve semantic keys in gameplay code so IDs can be migrated centrally.
- Do not treat a successfully formatted ID as evidence that it is available, safe, or licensed.

## Preloading

- Preload only approved, critical assets needed soon after join or before a bounded transition.
- Prefer instances already configured with their content properties so the same object shape is tested and used.
- Avoid preloading an entire library at startup; it increases join work and memory pressure.
- Treat preload errors as observable results. Keep fallbacks for audio and visual content.
- Measure actual join and transition impact before expanding the preload set.

## Safe batch contract

Represent work as an array, even if the public catalog is a dictionary:

```lua
export type AssetRequest = {
    key: string,
    contentId: string,
    assetType: string,
}

export type AssetResult = {
    key: string,
    ok: boolean,
    error: string?,
}
```

Convert maps explicitly:

```lua
local requests = {}
for key, entry in pairs(catalog) do
    table.insert(requests, {
        key = key,
        contentId = entry.contentId,
        assetType = entry.assetType,
    })
end

table.sort(requests, function(a, b)
    return a.key < b.key
end)

local expectedCount = #requests
```

Never use `#catalog` when `catalog` is keyed by strings. The length operator is only reliable for sequences.

## Completion and error rules

- Keep exactly one result for every input request.
- Use `task.spawn` rather than deprecated `spawn` when concurrency is justified.
- Bound concurrency instead of starting an unbounded task per asset.
- Increment completion in one place and signal/callback exactly once.
- Wrap each external operation with `pcall`, retain the actual error, and distinguish transient failure from invalid configuration.
- Retry transient failures only with a fixed limit and backoff.
- Preserve partial success in the result set, but do not report the whole batch as successful when required items failed.
- Cancel or ignore late work after the owning screen, round, or player context is destroyed.
- Clean up temporary instances and event connections deterministically.

## Model loading boundary

If a design genuinely requires dynamic model insertion, stop and verify the current platform-supported mechanism, ownership rules, server-only boundary, allowlist, and security review with `$roblox-docs`. Do not expose a client-controlled numeric ID to `InsertService`, and do not execute scripts contained in a dynamically loaded hierarchy.

## Recommended verification

Test these cases independently:

1. empty request list;
2. one valid approved asset;
3. malformed content ID;
4. unavailable or permission-blocked asset;
5. mixed success/failure batch;
6. callback/signal fires once;
7. owning UI/player/round is destroyed mid-load;
8. retry limit is reached;
9. fallback appears and no infinite yield occurs;
10. join time and memory remain acceptable on target devices.
