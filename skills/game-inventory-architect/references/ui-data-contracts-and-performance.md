# UI data contracts and performance

## Ownership split
Client owns ephemeral presentation state:
- selected tab, search query, filter and sort selection;
- selected item, hover, tooltip, focus and drag preview;
- open/closed panels and local animation state.

Server owns authoritative gameplay state:
- item definitions used for rules, ownership, quantity, rarity, currency;
- capacity, equipment, party/storage membership and unlocks;
- rewards, purchase result, egg outcomes and trade status.

Never accept the UI's local representation as proof of ownership.

## Snapshot and delta contract
A small inventory can receive a full sanitized snapshot on open/join. Larger or frequently changing inventories may use a revisioned delta stream:

    {
        schemaVersion = 1,
        revision = 42,
        changes = {
            { op = "upsert", recordId = "record-1", item = { definitionId = "potion", quantity = 2 } },
            { op = "remove", recordId = "record-2" },
        },
    }

The client detects a revision gap and requests a fresh snapshot. The server filters hidden fields and never sends secrets such as hidden egg outcomes, server-only roll seeds or internal anti-abuse state.

## Stable identity
Every row, slot, drag payload and selection uses a stable ID. Array indices are presentation positions only. Sorting/reordering should not change ownership identity. Validate the ID again on the server when the user confirms an action.

## Large inventories
- Use paging or virtualized scrolling for large catalogs.
- Keep only visible item cards mounted when practical.
- Cache static definition metadata and thumbnails separately from per-player state.
- Avoid transmitting full model or metadata blobs for every card.
- Search and sort locally over the sanitized view when the dataset is modest.
- For server-side pagination, define cursor semantics and a stable ordering key.
- Debounce search; do not create DataStore traffic for view-only changes.
- Avoid firing one remote per slot when a bounded snapshot or batch response is safer.
- Profile client memory, UI instance count, image decode and replication payload size.

## UI framework
Use the project's current approach (plain Instances, Fusion, React-Lua/Roact or another established framework). Do not add a framework to solve inventory-domain concerns. Keep the UI contract framework-neutral and testable.
