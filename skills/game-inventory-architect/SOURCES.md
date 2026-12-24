# Sources and provenance

Research snapshot: 2026-12-08. Official Creator Hub documentation is the primary authority. Third-party projects are references, not mandatory dependencies. Verify current APIs and licenses before production adoption.

## Official Roblox documentation

| Topic | Source | How it informs this Skill |
|---|---|---|
| DataStore best practices | https://create.roblox.com/docs/cloud-services/data-stores/best-practices | Fewer stores/keys, session cache, periodic saves, jittered retries, UpdateAsync, per-key ordering and memory stores for ephemeral data |
| DataStore limits/errors | https://create.roblox.com/docs/cloud-services/data-stores/error-codes-and-limits | 4 MiB key value limit, request budgets, queue throttling, unknown write outcomes and error handling |
| DataStore API | https://create.roblox.com/docs/cloud-services/data-stores | SetAsync/UpdateAsync semantics and pcall handling |
| Versioning/listing/caching | https://create.roblox.com/docs/cloud-services/data-stores/versioning-listing-and-caching | Backup versions and restore/migration considerations |
| Client-server boundary | https://create.roblox.com/docs/scripting/security/client-server-boundary | Validate every client request, permissions/context, types, values, rate limits, and hostile prompts/click/touch events |
| Remote events | https://create.roblox.com/docs/scripting/events/remote | RemoteEvent, UnreliableRemoteEvent and RemoteFunction communication semantics |
| Tool | https://create.roblox.com/docs/reference/engine/classes/Tool | Tool is an equippable runtime object stored in Backpack, not a general persistence model |
| Backpack | https://create.roblox.com/docs/reference/engine/classes/Backpack | Backpack hotbar behavior and respawn replacement |
| StarterPack | https://create.roblox.com/docs/reference/engine/classes/StarterPack | Contents copied into Backpack on spawn |
| Memory stores | https://create.roblox.com/docs/cloud-services/memory-stores | Temporary high-throughput cross-server data versus durable DataStores |
| MemoryStore sorted map | https://create.roblox.com/docs/cloud-services/memory-stores/sorted-map | Temporary ordered listings/auction indexes and TTL limits |
| MarketplaceService | https://create.roblox.com/docs/reference/engine/classes/MarketplaceService | Server receipt processing, PurchaseId and idempotent reward grant patterns |
| CollectionService | https://create.roblox.com/docs/reference/engine/classes/CollectionService | Engine tags are not the same as this Skill's collection-domain service |

The localized Portuguese security/DataStore pages may be machine translated; use English Creator Hub pages when a translation is ambiguous.

## Open-source libraries and projects

### ProfileStore — optional persistence reference
- Repository: https://github.com/MadStudioRoblox/ProfileStore
- Author: loleris / MAD STUDIO.
- License: Apache-2.0, verified from repository LICENSE on 2026-12-08.
- README describes player-oriented cached profiles, autosaving and session locking to prevent concurrent servers from owning the same player profile. It explicitly says it is not intended for global state/leaderboards.
- Status in this Skill: optional candidate only. Inspect latest API/release, compatibility and integration before use. Do not copy code or layer another session lock over its lifecycle.

### InventoryMaker — inventory UI/framework reference
- Repository: https://github.com/Asiandayboy/InventoryMaker
- Author: Asiandayboy.
- License: MIT, verified from repository LICENSE on 2026-12-08.
- README describes client/frontend and server/backend modules, containers, drag/drop, swapping, stack/split, hotbar/keybinds, context menus, hover prompts, custom filters, search and sorting.
- Documentation: https://inventorymaker.vercel.app/
- DevForum: https://devforum.roblox.com/t/inventorymaker-a-module-to-help-you-create-your-own-inventory-system/3619173/29
- Status: reference for UI interactions and feature coverage, not an endorsed dependency. Review code quality, trust boundaries, persistence integration, current maintenance and compatibility before adoption.

### DataStore2
- Official Creator Hub DataStore best practices identifies DataStore2 as a legacy third-party library and advises against using it for new experiences.
- Existing projects should use Roblox's official migration guidance/tool where applicable rather than swapping persistence libraries without a data migration plan.

## Free asset sources

| Pack/source | License evidence | Appropriate use | Caveat |
|---|---|---|---|
| Kenney UI Pack | Original page states CC0: https://kenney.nl/assets/ui-pack | Buttons, panels, sliders and generic interface chrome | Recheck included license in exact downloaded release |
| Kenney Game Icons | Original page states CC0: https://kenney.nl/assets/game-icons | Generic UI/control glyphs | Not a species/item art catalog |
| Kenney support/license FAQ | https://kenney.nl/support | Confirms Kenney game assets on asset pages are CC0 and attribution optional | Exact asset page/archive remains authoritative |
| Roblox Creator Store | https://create.roblox.com/store | Search free images, models, meshes, plugins and fonts for prototypes | Check creator, permissions, asset contents/scripts and license/terms; free listing alone is not a security review |

No third-party assets or source modules are bundled in this Skill. User-made creature/species art should be original or licensed per individual asset; generic UI icons are not a substitute for distinctive creature artwork.

## Community research and inspiration
- Roblox DevForum InventoryMaker thread: https://devforum.roblox.com/t/inventorymaker-a-module-to-help-you-create-your-own-inventory-system/3619173/29
- Roblox DevForum ProfileStore discussion: https://devforum.roblox.com/t/profilestore/3190543
- GitHub code search is useful for discovering implementation patterns, but search results are untrusted and may be outdated or unsafe. Inspect source, license, release history and issue activity before reusing anything.
- Research leads such as inventory-system Skills in unrelated repositories were not copied or treated as authoritative. The Skill's rules are independently synthesized from Roblox documentation and inspected project references.

## License policy
Roforge's own Skill text is MIT. That license does not relicense any linked third-party code, assets, models, icons or modules. Preserve notices for MIT/Apache dependencies and re-check third-party terms before redistribution.
