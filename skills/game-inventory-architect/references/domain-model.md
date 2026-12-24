# Inventory domain model

## Definitions are not ownership
A definition is a trusted template. An owned record is a player's particular copy. This distinction is the foundation for stacking, uniqueness, mutable stats, economy and persistence.

Example definition catalog (server-owned):

    local ItemDefinitions = {
        Potion = {
            definitionId = "consumable.potion.basic",
            category = "Consumable",
            maxStack = 20,
            baseWeight = 0.25,
            tradable = true,
            consumable = true,
        },
        CaptureOrb = {
            definitionId = "tool.capture_orb",
            category = "Utility",
            maxStack = 99,
            baseWeight = 0.05,
            tradable = true,
            consumable = true,
        },
    }
    return ItemDefinitions

An inventory record stores only the state needed to represent ownership:

    {
        recordId = "server-generated-record-id",
        definitionId = "consumable.potion.basic",
        quantity = 3,
        containerId = "main-bag",
    }

A unique instance:

    {
        instanceId = "server-generated-unique-id",
        definitionId = "creature.species.windbird",
        level = 12,
        experience = 340,
        traits = {}, -- bounded schema, server-generated
        nickname = "Tempest",
        variantId = "shiny",
        state = "Stored",
    }

Never use an array index as identity. Sorting, splitting, merging, pagination and compaction all change indices. Do not use display names because they can change or collide. Generate IDs on the server using an appropriate unique-ID strategy and validate format/length.

## Stack policy
Two stacks may merge only when their definition and all stack-relevant metadata match. Do not merge items with different durability, binding, expiration, ownership restrictions or generated attributes unless the design explicitly defines that behavior. Splitting reduces the source and creates/updates a destination in one mutation. Reject zero, negative, fractional, NaN, infinite or over-limit quantities.

## Capacity
Choose slots, weight or both:
- Slots: predictable UI and simple validation.
- Weight: expressive survival/RPG rules but requires trusted weights and efficient total calculation.
- Hybrid: define exactly which item categories count and whether equipped items occupy bag capacity.

Define behavior when capacity upgrades change or a container is full. Never silently discard overflow. Return an explicit result: reject, drop to a server-controlled overflow container, or use a designed mailbox/recovery path.

## Sources and sinks
Create a table for every operation with source, sink, authority, preconditions, persistence and idempotency key. Examples:
- Pickup: world drop -> player container; verify server drop exists and player is in range.
- Quest reward: reward service -> inventory; server determines reward and operation ID.
- Consume: player container -> consumed state/effect; verify ownership and cooldown.
- Equip: inventory -> equipment slot reference; item remains owned.
- Sell: inventory -> removed record plus currency credit; both values change together.
- Trade: one owner's record -> other owner; use recoverable transaction protocol.

## State machines
Use explicit states rather than unrelated booleans. Example:
- Item: Stored -> Equipped -> Stored; Stored -> InTransfer -> Transferred; Stored -> Consumed.
- Egg: Incubating -> Ready -> Hatching -> Hatched.
- Trade: Draft -> Offered -> Confirmed -> Committing -> Completed; or Cancelled/Expired/FailedRecoverable.

Specify legal transitions and who can trigger each. State names are domain examples, not built-in Roblox enums.

## Avoid overengineering
Do not add global item registries, event sourcing, distributed locks, sharded inventories or per-item DataStores without a concrete need. A player profile with a well-bounded inventory is a strong default. Add complexity only when scale, cross-server behavior or product requirements justify it.
