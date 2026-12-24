# Creature collection and egg lifecycle

## Species definition versus owned creature
A species catalog is static game content. A creature instance is one player's unique owned creature. The catalog may contain base stats, type/element, biome/habitat, model/animation keys, allowed forms, evolution paths and display data. The owned record contains mutable progression and generated traits.

Example profile shape (illustrative, not a required schema):

    {
        schemaVersion = 1,
        creatureRoster = { "creature-uuid-a", "creature-uuid-b" },
        creatureStorage = {
            ["box-01"] = { "creature-uuid-c", "creature-uuid-d" },
        },
        creatures = {
            ["creature-uuid-a"] = {
                speciesId = "windbird",
                level = 7,
                experience = 120,
                nickname = "Brisa",
                variantId = "normal",
                traitSeed = 4812,
                status = "Party",
            },
        },
        eggs = {},
    }

Keep only the fields needed to reconstruct state. Model Instances, rigs, animation tracks, thumbnails and active follower models are runtime presentation, never profile data.

## Party and storage
Represent party/roster as ordered stable IDs referencing creature records. Enforce party capacity, no duplicate IDs, ownership and valid state. Storage boxes are containers of IDs with explicit capacity and ordering. Moving a creature between party and storage updates both references atomically. If a creature is released, traded or deleted, remove every reference before removing the record.

Do not duplicate full creature records inside both roster and storage arrays. Avoid multiple sources of truth.

## Egg state
An egg is an owned unique item with explicit lifecycle. Example:
- Incubating: server-owned progress/time policy.
- Ready: conditions met.
- Hatching: operation started and result reserved.
- Hatched: egg consumed and creature record created.

The server determines the species/outcome and persists it once. If the outcome should remain hidden, store it server-side and do not replicate it until the reveal is authorized. A client-side animation can show anticipation but must not generate the reward.

## Exactly-once illusion and recovery
Distributed systems cannot rely on a visual event to guarantee a mutation. Persist an operation ID and hatch state. A robust pattern:
1. Validate egg ownership and readiness.
2. Create or retrieve a durable hatch operation ID.
3. Resolve and record the outcome once on the server.
4. Mark the egg as Hatching/consumed within the same profile mutation or recoverable transaction.
5. Create the creature record using that operation ID as the deduplication key.
6. Mark Hatched and return the same result for retries.
7. Trigger reveal effects only after the authoritative result exists.

If the player disconnects mid-reveal, the creature remains owned and can be shown on next join. Never reroll because the client did not receive the animation.

## Biomes and reward tables
A biome or nest is server-validated acquisition context. The server determines which spawn/reward table applies and rolls the outcome. A client may request an interaction with a nest identifier, but must not submit the desired species, rarity, odds, biome or reward. Record source context only if it is useful for provenance, analytics or game mechanics.

## Model handoff to 3D viewer
Inventory owns the selected creature ID and the sanitized display data needed by UI. The 3D Item & Creature Viewer owns ViewportFrame/WorldModel, camera framing, model lifecycle, animation preview and render optimization. Do not store a live model or camera state in the inventory domain.
