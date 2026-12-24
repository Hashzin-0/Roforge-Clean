---
name: game-inventory-architect
version: 1.0.0
description: Design secure, scalable Roblox game inventories, item ownership, collections, equipment, creature rosters, persistence and item transactions.
license: MIT
compatibility:
  - Roblox Studio
  - Luau
  - DataStoreService and MemoryStoreService
  - ProfileStore as an optional third-party integration
entrypoint: SKILL.md
references:
  - references/domain-model.md
  - references/persistence-and-session-ownership.md
  - references/secure-mutations-and-transactions.md
  - references/creature-collection-and-eggs.md
  - references/equipment-tools-and-loadouts.md
  - references/ui-data-contracts-and-performance.md
  - references/economy-trading-and-monetization.md
  - references/libraries-assets-and-inspiration.md
  - examples/README.md
  - examples/creature-collection-model.md
  - examples/transactional-consume-equip.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---
# Game Inventory Architect — Roblox Skill

## Mission
Design the inventory as a server-authoritative gameplay domain, not as a collection of UI slots. Deliver a coherent model for item definitions, owned instances, stack rules, containers, capacity, equipment, collections, creature rosters, eggs, persistence, replication and safe mutations. Keep presentation independent from ownership and storage.

The Skill supports survival inventories, RPG equipment, loot systems, creature/egg collection games, card collections, crafting materials, cosmetics, hotbars, storage boxes and player-to-player exchange when explicitly required.

## Activation
Activate when the request concerns:
- designing, implementing, auditing or debugging an inventory, backpack, storage, collection, item index or item database;
- item definitions versus owned item instances, unique IDs, stacking, splitting, merging, capacity, weight, slots, sorting, filtering or search;
- pickup, loot, consume, sell, discard, craft, purchase, reward, equip, unequip, hotbar or loadout flows;
- creature collection, party/roster, storage boxes, eggs, hatching ownership, species variants, traits, levels or per-creature metadata;
- saving/loading inventory, DataStore schema, migrations, session ownership, duplication, lost items or persistence failures;
- trading, auction listings, item transfer, receipt grants or economy consistency;
- synchronizing inventory state between server and UI, pagination, large collections or inventory performance.

Do not activate as the primary specialist when:
- the request is only visual layout or responsive behavior — Responsive UI Engineer;
- the request is primarily TweenService animation choreography — UI Motion Engine;
- the request is rendering, camera orbit or inspection of a 3D model — 3D Item & Creature Viewer;
- the task is reconstructing a screenshot — UI Reverse Engineering;
- the task is broad UI framework, navigation, component or project-wide architecture — Roblox UI Architecture.

A UI task may invoke this Skill for its data contract and another specialist for presentation. Never absorb the other specialist's responsibility.

## Mandatory project inspection
1. Read repository/project instructions, including AGENTS.md, Rules.md and local guidance. Inspect the actual hierarchy, scripts, dependencies, remotes, profile/data modules, schema, tests and current inventory behavior.
2. Identify the existing persistence owner. Do not introduce a second profile/session manager or duplicate source of truth.
3. Establish whether the project uses plain Instances, a framework, Rojo/Wally, a profile library or a custom persistence layer. Do not assume any of them.
4. Map every item source and sink: spawn, pickup, reward, shop, quest, craft, consume, sell, drop, trade, delete, equip and unequip.
5. Identify trust boundaries and whether each operation can affect currency, progression, another player or persistent state.
6. Record current data format and migration constraints before proposing a schema change.

## Required design workflow
1. Define invariants. State what it means for an item to exist, be owned, be equipped, be consumed, be transferred and be saved. Define uniqueness, stackability, capacity, valid locations and conservation rules.
2. Separate definitions from owned state. Definitions describe what an item/species is; owned instances describe this player's copy and mutable state. Never persist full model Instances or client-supplied definitions.
3. Choose item identity. Stackable fungible items may use definition ID plus quantity. Unique items require stable server-generated instance IDs. Do not use array positions, display names, asset IDs or UI slot numbers as identity.
4. Model containers. Define container IDs, allowed item categories, capacity (slots, weight or both), slot rules, stack limits and whether container nesting is allowed. Prevent cycles and unbounded recursive containers.
5. Model transitions. Specify state machines and preconditions for pickup, grant, split, merge, consume, equip, unequip, sell, trade and hatch. Each transition must have one owner and an explicit result.
6. Keep mutations atomic. Validate all preconditions before committing. For multi-item operations, update all affected state together or provide a deliberate rollback/compensation strategy. Do not yield midway through a partially applied in-memory mutation.
7. Enforce server authority. The client sends intent and minimal identifiers, never the resulting quantity, price, rarity, reward, owner, stat roll or inventory delta. The server loads trusted definitions and calculates outcomes.
8. Persist through the existing session owner. Use the project's profile abstraction if present. Otherwise design a single owner for loading, caching, saving, retries, shutdown and session conflicts. Do not write to DataStore for every click.
9. Replicate a safe view. Send only fields the client needs. Prefer initial snapshot plus versioned/delta updates where scale justifies it. UI never becomes authoritative.
10. Test failure paths. Include duplicate remote requests, stale UI, insufficient quantity, full capacity, simultaneous actions, player departure, save failure, rejoin, respawn and interrupted trade.
11. Deliver the domain model, Luau modules, instance hierarchy, remotes/contracts, persistence plan, migration notes, UI view contract and Studio test matrix.

## Domain model

### Item definitions
A server-owned catalog keyed by stable definitionId. Typical fields:
- definitionId, displayName, category, description;
- maxStack, isUnique, tradable, droppable, consumable;
- baseWeight, rarity, iconAssetId, modelAssetId where applicable;
- server-owned behavior/configuration references from an allowlisted registry.

Definitions are configuration, not player inventory. Keep them in trusted server modules or a versioned content catalog. Replicate a deliberately filtered presentation catalog if needed. Never accept a client-provided price, rarity, effect, asset path or module name as truth.

### Owned item records
A stack record may contain definitionId and quantity plus a stable stack/record ID if operations need durable references. A unique item record needs a server-generated instanceId, definitionId, mutable attributes and optional acquisition metadata. Persist only serializable primitive/table data. Never persist Instances, functions, userdata, CFrames or model references.

Mutable attributes must be schema-bounded and type-checked. Examples: durability, upgrade level, roll seed, binding state, acquisition timestamp and cosmetic variant. Avoid unbounded arbitrary metadata.

### Invariants
- A unique instance ID exists in exactly one ownership/location record at a time.
- Stack quantity is an integer greater than zero and never exceeds the definition's max stack.
- A stack only merges with a compatible definition and compatible mutable metadata.
- Equipped items remain owned and are referenced by an equipment slot; do not create a second copy.
- An item cannot be consumed, sold, dropped and traded by competing requests more than once.
- Container capacity and category constraints are checked on the server after the final state is calculated.
- Currency and item changes are committed consistently; never grant one side of a trade if the other side did not commit.
- Unknown definitions and malformed persisted records are quarantined/reported, not silently converted into valuable items.

## Architecture boundaries
Use the smallest useful separation:
- ItemCatalog: trusted immutable definitions and validation.
- InventoryService: server-authoritative ownership, containers and mutations.
- EquipmentService: slot rules and equipped state, if distinct complexity warrants it.
- Collection domain module: species discovery, roster, storage and egg lifecycle; distinguish this from Roblox's engine CollectionService.
- InventoryRepository or profile adapter: persistence access through the existing session owner.
- InventoryRemotes: narrow request/response transport, never business logic.
- InventoryView: client-facing sanitized snapshot and deltas.
- UI components: display, input and local ephemeral selection only.

Do not create one module per noun by default. Boundaries should reflect real change and ownership.

## Persistence and concurrency
- Load once per player session, mutate a server-local profile and save at bounded intervals/checkpoints.
- Prefer a single profile key while it fits safely within Roblox's per-key limits and access patterns. Split only with explicit consistency and migration design.
- Use UpdateAsync when read-modify-write concurrency matters. Its callback cannot yield. SetAsync can overwrite concurrent writes.
- Add bounded retries with exponential backoff and jitter for transient failures; do not retry permanent validation failures.
- Preserve per-key write ordering. A failed write can have an unknown outcome; verify before blindly replaying non-idempotent grants.
- Use session locking or equivalent ownership protocol for player profiles. A stale server must not continue saving after it loses ownership.
- Save on periodic autosave, player leave, server shutdown and critical purchase/reward checkpoints. Do not rely on only PlayerRemoving or BindToClose.
- Monitor DataStore request budgets and serialized profile size. Keep margin below the 4 MiB per-key limit.
- Use DataStore version history and explicit schema migrations. Migrations must be deterministic, idempotent and tested on copied fixtures.
- Use MemoryStore for ephemeral cross-server coordination, listings, queues or short-lived locks—not as the only durable player inventory store.
- Never add a second session lock on top of a library that already owns profile lifecycle.

ProfileStore is an optional third-party candidate. Verify current API, maintenance, release, license, compatibility and integration before adoption. It is not a Roblox built-in and is not a universal requirement. DataStore2 is legacy and should not be selected for new experiences.

## Security rules
- Treat every client-originated remote, ProximityPrompt, ClickDetector and Touched event as an untrusted request surface.
- Validate argument count, type, structure, string length, numeric finiteness, integer bounds and allowed enum values.
- Resolve definitions and prices on the server; client sends an allowlisted action and item/slot ID only.
- Check ownership, current container, quantity, capacity, equipped state, player state, distance, shop/zone permission and cooldown.
- Rate-limit expensive or repeatable actions on the server per player and action.
- Use operation IDs/idempotency keys for grants, purchases, trades and replay-sensitive mutations. A request replay must not duplicate rewards.
- Never accept arbitrary Instance paths, asset IDs, module names, arbitrary property names or code from the client.
- Do not trust a local UI's disabled state or a client-side inventory snapshot.
- Avoid yielding inside critical multi-step mutation sections. If a persistence or cross-server call must yield, use a transaction state/lock and define recovery.
- Clean up per-player connections, caches and rate-limit state when sessions end.

## Creature and egg collections
Model a species definition separately from a player's owned creature instance:
- species definition: species ID, display metadata, base stats, allowed forms, habitat/biome tags, model/animation references and evolution rules;
- owned creature: unique creature ID, species ID, level, experience, traits/IV-like rolls, nature/personality, nickname, variant, acquisition, status and owner;
- roster/party: ordered references to owned creature IDs, with a hard slot limit;
- storage: containers/boxes containing creature IDs, with capacity and stable ordering;
- egg: unique egg ID, species or hidden outcome policy, origin, incubation progress/state and hatch eligibility.

The server determines egg outcome and persists the result exactly once. Reveal animation is presentation only: it must not roll the species again or be proof of a successful hatch. Persist the transition from egg to creature atomically (or via recoverable transaction state) so reconnects cannot lose or duplicate the hatch. Keep secret outcomes server-only until reveal authorization. Do not store live creature Models in the profile.

For biome-based collection games, biome is acquisition metadata or a server-validated source context, not a client-authoritative rarity modifier. The server determines which spawn/reward table applies and rolls the outcome. A client must not choose a biome, spawn source or reward table to claim a rare creature.

## Roblox Tool and Backpack boundary
Roblox Backpack, StarterPack, StarterGear and Tool serve the built-in tool hotbar and character equipment lifecycle. They are not a replacement for a custom RPG inventory, creature collection, storage box or item database. Use Tool only when an actual held/activated world tool is part of the design. Treat the Tool instance as a runtime projection of server-owned state, not the canonical ownership record.

## UI and performance contract
- The client owns selected tab, search text, sort mode, selected item, hover/tooltip and local animation state.
- The server owns item ownership, quantity, currency, capacity, equipment, rarity, unlocks, trade state and reward outcomes.
- Send compact snapshots and deltas with a schema/version and monotonic revision number when appropriate.
- Include stable IDs in every UI row; never send array index as identity.
- Paginate or virtualize very large collections; do not create thousands of full UI trees at once.
- Debounce search/sort locally. Do not call DataStore when sorting or opening a tab.
- Cache static definitions; replicate only what the player can know.
- Keep 3D rendering and camera lifecycle in 3D Item & Creature Viewer; inventory owns only which creature is selected/owned and the handoff contract.

## Trading and monetization
Trading is out of scope unless requested, but when present it is a high-risk transaction:
- Use explicit offer state, participant confirmation, expiry, ownership revalidation and a single commit point.
- Lock affected inventories in a deterministic order to avoid deadlocks.
- Record a unique transaction ID and durable completion marker; make replay safe.
- Do not rely on two independent profile saves succeeding at exactly the same time. Design a recoverable transfer protocol and reconciliation.
- For developer products, grant through the server receipt handler (ProcessReceipt or current BindReceiptHandler API), keyed by PurchaseId, and make grants idempotent. A prompt-finished client event is not proof of payment.

## Asset and library policy
Prefer no required external asset. Inventory architecture is mostly data and state correctness. For optional UI prototypes, catalog free asset packs with exact license and source. Kenney UI Pack and Game Icons are listed as CC0 by their original pages; verify the specific downloaded archive's license before shipping. InventoryMaker is a MIT-licensed open-source inventory framework reference; evaluate its code and API boundaries before reuse. ProfileStore is Apache-2.0 and optional. Do not bundle assets, modules or source code into this Skill without checking attribution, notices, license scope and provenance.

## Roforge constraints
Roforge is a Roblox UI authoring/catalog application, not a running Roblox game backend. This Skill is documentation and design guidance; it does not add inventory runtime APIs to Roforge or imply that the current editor can persist player inventories. Its UI document schema and preview are not an inventory database. Do not introduce backend dependencies or change Roforge's own application data model to simulate a Roblox game inventory.

## Required deliverables for non-trivial tasks
1. Domain model and invariants.
2. Trusted item/species catalog and owned instance schema.
3. Server service/module boundaries and state transitions.
4. Remote contract with validation and rate limits.
5. Persistence/session ownership, autosave and migration strategy.
6. Client view contract and large-list performance strategy.
7. Failure/recovery and duplication test matrix.
8. Studio hierarchy/script placement and complete Luau when requested.
9. Asset/library provenance and explicit limitations.

## Completion criteria
No client-authoritative item mutation; no ambiguous ownership; stable IDs; explicit stack/capacity/equip rules; persistence owned by one session layer; replay-safe grants; tested failure paths; migration and Studio validation plan. If Roblox Studio testing was not performed, state so.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill.
