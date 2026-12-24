# Example: consume a stack and equip a unique item

The snippets show the shape of a service, not a complete networking or persistence package. Integrate with the active profile/session abstraction.

## Consume intent
    local function consumeItem(profile, itemRecordId, amount, definitions)
        if type(itemRecordId) ~= "string" or #itemRecordId > 80 then
            return false, "InvalidRequest"
        end

        if type(amount) ~= "number"
            or amount ~= amount
            or amount == math.huge
            or amount == -math.huge
            or amount % 1 ~= 0
            or amount < 1
            or amount > 20 then
            return false, "InvalidQuantity"
        end

        local record = profile.inventory[itemRecordId]
        if not record then
            return false, "ItemNotOwned"
        end

        local definition = definitions[record.definitionId]
        if not definition or not definition.consumable then
            return false, "NotConsumable"
        end

        if record.quantity < amount then
            return false, "InsufficientQuantity"
        end

        -- All preconditions are checked before the state mutation.
        record.quantity -= amount
        if record.quantity == 0 then
            profile.inventory[itemRecordId] = nil
        end

        return true, "Consumed"
    end

The actual server remote must also validate player/session state, rate limit, effect preconditions and idempotency for replay-sensitive consumption. If the effect and inventory debit must be atomic, commit them in one domain operation.

## Equip a unique record
    local function equipUnique(profile, instanceId, slot, slotRules)
        if type(instanceId) ~= "string" or type(slot) ~= "string" then
            return false, "InvalidRequest"
        end

        local creature = profile.creatures[instanceId]
        if not creature then
            return false, "ItemNotOwned"
        end

        if not slotRules[slot] then
            return false, "InvalidTargetSlot"
        end

        if creature.state ~= "Stored" and creature.state ~= "Party" then
            return false, "ItemUnavailable"
        end

        -- Example: equipment points at the owned creature; no second record is made.
        local previous = profile.equipment[slot]
        profile.equipment[slot] = instanceId

        if previous and previous ~= instanceId then
            local oldCreature = profile.creatures[previous]
            if oldCreature then
                oldCreature.state = "Stored"
            end
        end

        creature.state = "Equipped"
        return true, "Equipped"
    end

Production code must handle cross-slot uniqueness, party capacity, slot compatibility, old equipment cleanup, operation IDs and the project's actual transaction/session layer.
