# Equipment, hotbars and loadouts

## Equipment is a reference, not a duplicate
Store equipment slots as references to owned instance IDs or stack record IDs. Validate slot compatibility, ownership and item state. Unequipping clears the reference and returns the item to its valid container. Prevent one unique instance from occupying multiple incompatible slots unless the design explicitly permits it.

Example:

    equipment = {
        Head = "item-instance-123",
        Weapon = "item-instance-456",
        Companion = "creature-uuid-a",
    }

A loadout is a named set of references and configuration, not another copy of the inventory. Validate every referenced item when activating a loadout because an item may have been sold, transferred or deleted since the loadout was saved.

## Roblox Tool and Backpack
Roblox Tool is an Instance that a Humanoid can equip. Player tools live in Backpack and equipped tools move into the Character. Backpack is replaced when a character respawns; StarterPack and StarterGear are copied into the new Backpack. This engine lifecycle is useful for actual held/activated tools.

A custom inventory should remain the canonical domain. A Tool can be spawned as a runtime representation of a server-owned weapon/tool after validating ownership. On death/respawn, rebuild the runtime Tool projection from authoritative equipment state. Do not treat the Backpack hierarchy as the sole persistent database for a game collection.

## Hotbar
A custom hotbar is an ordered list of stable item references. It can point to consumables, abilities, creatures or actual Tool projections. Define what happens when an item is moved, consumed, sold, transferred or no longer compatible. Keep the mapping stable when the inventory list is sorted.

## Respawn and lifecycle
Character death is not item deletion. Distinguish:
- persistent ownership;
- equipped selection;
- current Character runtime projection;
- temporary world drop;
- death-loss rules (only if explicitly designed).

On CharacterAdded, reconstruct only allowed runtime equipment from the server-owned profile. Handle duplicate CharacterAdded events and asynchronous asset loading safely. Clean connections and old Tool instances on character replacement.
