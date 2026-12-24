# Game Inventory Architect — implementation checklist

## Discovery
- [ ] Read repository and local agent rules.
- [ ] Identify existing profile/persistence owner and current schema.
- [ ] Map all item sources, sinks, remotes and runtime projections.
- [ ] Classify stackable, unique, consumable, tradable, equippable and bound items.
- [ ] Define capacity and container rules.

## Domain correctness
- [ ] Definitions are separate from player-owned records.
- [ ] Unique records have stable server-generated IDs.
- [ ] Stack quantities are positive integers and respect maxStack.
- [ ] Every item has exactly one ownership/location state.
- [ ] Equipment references owned records without duplicating them.
- [ ] Mutations preserve conservation and capacity invariants.
- [ ] Unknown/malformed records have a recovery/quarantine path.

## Security
- [ ] Server resolves prices, rewards, definitions and outcomes.
- [ ] Every remote validates types, structure, ranges, ownership, context and permissions.
- [ ] Prompts, ClickDetectors and Touched are treated as client-triggerable.
- [ ] Server rate limits sensitive actions.
- [ ] Grants/purchases/trades/hatches are idempotent.
- [ ] No arbitrary client-supplied path, asset, module or property mutation.

## Persistence
- [ ] One session owner controls load, cache, save and release.
- [ ] Session lock prevents concurrent profile writers.
- [ ] No DataStore write per UI action.
- [ ] Bounded retry/backoff/jitter and per-key ordering are defined.
- [ ] Unknown write outcomes are reconciled before replay.
- [ ] Serialized size and request budget are monitored.
- [ ] Schema migrations are versioned, deterministic and fixture-tested.
- [ ] Leave and shutdown paths are covered.

## UI and performance
- [ ] UI receives a sanitized view, not the authoritative mutable profile.
- [ ] UI uses stable IDs rather than array positions.
- [ ] Large lists are paginated/virtualized.
- [ ] Sorting/searching does not write to DataStore.
- [ ] Client-only selection and hover state stay out of persistence.

## Special domains
- [ ] Egg outcome is server-determined and revealed once.
- [ ] Hatch transition is atomic or recoverable.
- [ ] Creature party/storage references are validated.
- [ ] Tool/Backpack is used only for actual hotbar tools.
- [ ] Trading has a recoverable transaction protocol if enabled.
- [ ] Developer product grants are receipt-based and idempotent.

## Verification
- [ ] Unit tests cover invariants and invalid inputs.
- [ ] Concurrency/replay/failure scenarios are tested.
- [ ] Migration fixtures are tested.
- [ ] Studio multiplayer test covers join/leave/rejoin/respawn.
- [ ] DataStore API access is tested only in an isolated test experience.
- [ ] No claim of Studio or live-game verification without evidence.
