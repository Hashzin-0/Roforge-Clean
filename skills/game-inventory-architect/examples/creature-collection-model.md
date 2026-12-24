# Example: creature collection and egg model

## Trusted species catalog
    local Species = {
        windbird = {
            displayName = "Windbird",
            biomeTags = { "meadow", "coast" },
            baseStats = { hp = 28, attack = 14, defense = 9, speed = 18 },
            modelKey = "creatures.windbird",
            allowedVariants = { "normal", "shiny" },
        },
    }
    return Species

The catalog is server-owned. The client may receive a sanitized display catalog, but not secret spawn weights or hidden outcome rules unless the game intentionally reveals them.

## Player-owned profile fragment
    local profileFragment = {
        schemaVersion = 1,
        creatures = {
            ["creature-a"] = {
                speciesId = "windbird",
                level = 4,
                experience = 0,
                variantId = "normal",
                nickname = nil,
                state = "Party",
            },
        },
        party = { "creature-a" },
        boxes = {
            ["box-1"] = {},
        },
        eggs = {
            ["egg-a"] = {
                state = "Incubating",
                progress = 0,
                hatchOperationId = nil,
            },
        },
    }

## Domain operations
- Add creature: generate a unique ID on the server, verify catalog definition and destination capacity, then insert record and destination reference in one mutation.
- Move to box: verify ownership and party/box rules; remove from source reference and add to destination atomically.
- Release: confirm explicit user action, check restrictions and remove all references before deleting the record.
- Hatch: resolve outcome once on server; use an operation ID and recoverable state; never roll from the client animation.

## Example hatch pseudocode
    local function hatchEgg(profile, eggId, operationId, rng)
        local egg = profile.eggs[eggId]
        if not egg then
            return false, "EggNotOwned"
        end

        if egg.state == "Hatched" then
            if egg.hatchOperationId == operationId then
                return true, egg.resultCreatureId
            end
            return false, "AlreadyHatched"
        end

        if egg.state ~= "Ready" then
            return false, "EggNotReady"
        end

        -- In production, persist/recover a stable operation result before revealing it.
        local speciesId = resolveServerOwnedOutcome(egg, rng)
        local creatureId = generateServerUniqueId()

        profile.creatures[creatureId] = {
            speciesId = speciesId,
            level = 1,
            experience = 0,
            state = "Stored",
        }
        egg.state = "Hatched"
        egg.hatchOperationId = operationId
        egg.resultCreatureId = creatureId

        return true, creatureId
    end

This is illustrative pseudocode: the helper functions and transaction durability must be implemented by the project's actual persistence owner. If a yield or crash can occur between writes, introduce an explicit pending operation and recovery routine rather than assuming this function is crash-atomic.
