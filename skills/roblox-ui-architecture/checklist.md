# Roblox UI Architecture — acceptance checklist

## Discovery
- [ ] Read project instructions, architecture docs and actual Explorer/Rojo structure.
- [ ] Inventory ScreenGuis, PlayerGui templates, scripts, ModuleScripts, RunContext, remotes and framework packages.
- [ ] Map require dependencies and entry points; identify circular imports and import-time side effects.
- [ ] Identify each state source and the authority allowed to mutate it.
- [ ] Separate confirmed evidence from assumptions and future requirements.

## Architecture
- [ ] Choose imperative, componentized imperative, declarative/reactive or hybrid for evidence-based reasons.
- [ ] Define feature/module boundaries and dependency direction.
- [ ] Keep UI presentation separate from gameplay/domain mutations.
- [ ] Define shared component APIs and avoid feature-to-feature private imports.
- [ ] Define layer categories, visibility policy, navigation stack and modal behavior.
- [ ] Avoid unnecessary global event buses, service locators, DI containers or global stores.
- [ ] Keep server-only logic and secrets out of replicated containers.

## State and contracts
- [ ] Separate transient view state from replicated and server-authoritative state.
- [ ] Define client/server request and response contracts.
- [ ] Validate every client-originated mutation on the server.
- [ ] Model loading, empty, error, success and disabled states explicitly.
- [ ] Avoid multiple sources of truth and stale asynchronous responses.

## Lifecycle
- [ ] Define initialization order and readiness dependencies.
- [ ] Give every connection, subscription, tween, task and created Instance an owner.
- [ ] Implement teardown for close, unmount, respawn, PlayerGui replacement and re-entry.
- [ ] Avoid duplicate event connections after repeated open/close cycles.
- [ ] Do not destroy shared roots or Instances owned by another subsystem.

## Validation
- [ ] Unit-test pure navigation/state transitions.
- [ ] Test duplicate open, close, back, modal priority and HUD suppression.
- [ ] Test client/server behavior with invalid and unauthorized requests.
- [ ] Test respawn, late data, errors, empty results and repeated requests.
- [ ] Inspect performance, connection count and memory after repeated mount/unmount.
- [ ] Verify with Roblox Studio client/server sessions and relevant devices.
- [ ] Document the architecture decision, migration path and remaining risks.

## Framework adoption
- [ ] Confirm maintenance, version, license, package source and installation method.
- [ ] Pin versions and follow the docs for that exact version.
- [ ] Do not start a new project on archived Roact/Knit.
- [ ] Do not mix multiple declarative renderers in the same UI tree.
- [ ] Ensure framework scopes/effects/subscriptions are cleaned up.
