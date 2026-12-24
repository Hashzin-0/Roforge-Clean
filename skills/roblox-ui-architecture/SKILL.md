---
name: roblox-ui-architecture
version: 1.0.0
description: Design maintainable Roblox UI systems with explicit module boundaries, layers, navigation, component contracts, state ownership, lifecycle and client-server separation.
license: MIT
compatibility:
  - Roblox Studio
  - Luau with --!strict
  - ScreenGui, PlayerGui, ModuleScript and RemoteEvent
  - Optional Rojo workflows
tags: [roblox, ui, architecture, modularity, components, state-management, navigation, client-server, lifecycle, luau]
entrypoint: SKILL.md
references:
  - references/architecture-foundations.md
  - references/layers-navigation-and-routing.md
  - references/components-and-feature-modules.md
  - references/state-dataflow-and-network-boundary.md
  - references/lifecycle-bootstrap-and-cleanup.md
  - references/framework-selection-and-integration.md
  - references/testing-accessibility-and-performance.md
  - references/libraries-tools-and-inspiration.md
  - examples/README.md
  - examples/feature-based-ui-system.md
  - examples/navigation-and-modal-stack.md
  - examples/imperative-to-modular-migration.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---

# Roblox UI Architecture

## Purpose

Design the structural architecture of a Roblox user-interface system: project organization, module boundaries, entry points, layers, navigation, reusable components, state ownership, data flow, client-server contracts, lifecycle, dependency management, testing and incremental evolution.

The output must be an architecture that a developer can implement and maintain in Roblox Studio. It is not a visual design generator. It does not infer a UI from screenshots, own responsive layout details, implement motion choreography, implement inventory domain rules, or render 3D models.

## Activation

Activate when the user asks to:
- architect, modularize, refactor or scale a Roblox UI system across multiple screens or features;
- design the folder/Explorer structure, bootstrap sequence, module graph or ownership boundaries for UI;
- establish a component system, UI layers, view manager, navigation stack, modal policy or screen routing;
- decide where UI state, domain state, network adapters, templates and controllers belong;
- compare imperative, component-based and declarative UI architectures or select a UI framework;
- resolve tangled UI scripts, circular dependencies, duplicated state, leaked connections or inconsistent view lifecycle;
- define contracts between UI features and gameplay services without coupling presentation to authoritative rules;
- create an architecture decision record, migration plan or scalable UI implementation blueprint.

## Non-goals and specialist boundaries

Do not activate as the primary specialist when the task is mainly:
- pixel reconstruction from a screenshot, video or mockup — **UI Reverse Engineering**;
- layout adaptation across viewport sizes, safe areas or input devices — **Responsive UI Engineer**;
- animation timing, TweenService orchestration, spring motion or microinteractions — **UI Motion Engine**;
- item ownership, inventory persistence, trading, equipment or collection domain rules — **Game Inventory Architect**;
- ViewportFrame, WorldModel, orbit camera or 3D item/creature previews — **3D Item & Creature Viewer**;
- SurfaceGui/BillboardGui terminals, diegetic panels or world-space interactions — **3D Interactive UI**;
- an anime-specific visual system or one geometric anime panel — **Anime UI Systems** / **Anime Panels**.

For cross-domain work, own the structural boundaries and integration contracts while the relevant specialist owns its domain implementation.

## Mandatory architectural rules

1. **Inspect before prescribing.** Establish whether the project is Studio-only, Rojo-managed, framework-based, template-first or declarative. Read the actual Explorer tree, entry points, module dependencies, UI templates, remote contracts and lifecycle code when available.
2. **Choose the smallest sufficient architecture.** Do not impose a framework, dependency-injection container, event bus, global store, service locator or micro-module pattern without a demonstrated need.
3. **Keep presentation separate from domain authority.** UI code renders state and expresses user intent. Server-side systems validate and execute gameplay mutations. A hidden or disabled button is not authorization.
4. **Make state ownership explicit.** Distinguish transient view state, client presentation state, replicated read models and server-authoritative/persistent game state.
5. **Define contracts before wiring features.** Specify inputs, outputs, error states, ownership, events and cleanup responsibilities. Avoid feature modules reaching into one another's private internals.
6. **Give every runtime object a lifetime.** Connections, subscriptions, input bindings, tweens, tasks, scopes and created Instances must have a clear owner and teardown path.
7. **Control startup order.** Use explicit initialization phases and dependency order. Avoid hidden work and circular requires at module import time.
8. **Do not mix UI frameworks casually.** Select one primary declarative renderer per application or coherent UI surface. Integrate other libraries only through explicit boundaries and demonstrated need.
9. **Preserve Studio editability where it matters.** A code-first tree is not automatically better than a Studio-authored template. Use a hybrid when designers need direct visual editing.
10. **Record trade-offs.** State why the selected approach fits the current complexity, team workflow and likely change vectors.

## Required workflow

### Phase A — Discovery and classification
- Inventory ScreenGuis, PlayerGui templates, UI scripts, ModuleScripts, RunContext, remotes, shared modules and framework dependencies.
- Map current entry points and require/import graph.
- Identify state sources and who is allowed to mutate them.
- Mark confirmed facts, assumptions and missing information separately.
- Do not treat the Explorer folder tree as proof of runtime ownership or replication behavior.

### Phase B — Architecture decision
- Choose imperative, componentized imperative, declarative/reactive or hybrid composition using the decision matrix in [framework selection](references/framework-selection-and-integration.md).
- Define feature boundaries, shared primitives, UI layer policy, navigation behavior and component APIs.
- Decide which data is client-local, server-owned, replicated or derived.
- Decide how startup, dependency injection and cleanup work.
- Reject unnecessary patterns and dependencies.

### Phase C — Contracts and structure
- Provide a proposed Explorer/Rojo tree with the purpose of each folder.
- Define bootstrap and initialization order.
- Define interfaces for UIManager, layers, feature controllers, components, state adapters and server-facing ports.
- Specify navigation and modal behavior, including back/close semantics.
- Define loading, empty, error, disabled and success states where relevant.
- Specify what is deliberately not shared across the client-server boundary.

### Phase D — Implementation plan
- Implement the smallest vertical slice first: bootstrap → one layer → one component → one state source → teardown.
- Add one feature at a time behind stable contracts.
- Preserve existing templates and public remotes unless migration is necessary.
- Do not migrate all screens to a framework solely for stylistic consistency.
- Keep domain mutations in the owning gameplay service.

### Phase E — Verification
- Test layer registration, navigation transitions, duplicate opens, close/back behavior and modal priority.
- Test player/character respawn, PlayerGui replacement, feature unmount and re-entry.
- Test asynchronous loading, errors, empty results, stale responses and repeated requests.
- Test server validation independently of UI controls.
- Inspect connection cleanup, require cycles, memory growth and UI performance.
- Verify with Roblox Studio client/server tests. A static code review is not runtime validation.

## Required deliverables

For a substantial architecture task, produce:
1. current-state map and evidence;
2. architecture decision with alternatives and trade-offs;
3. proposed Explorer/Rojo structure;
4. dependency and data-flow diagram;
5. contracts and ownership table;
6. navigation/layer policy;
7. lifecycle and cleanup policy;
8. staged migration/implementation plan;
9. acceptance tests and unresolved risks.

For a small question, answer only the relevant subset. Do not create a large architecture document for a one-screen UI with no evidence of future complexity.

## Quality bar

A good Roblox UI architecture has clear feature ownership, a predictable startup path, explicit state authority, composable components, stable contracts, bounded dependencies, recoverable view transitions and deterministic cleanup. It should remain understandable in Studio's Explorer and be testable without requiring every screen to run.

Read the relevant references progressively; do not dump the entire package into every response.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill. Se não houver referências especializadas, não inventar nem substituir por exemplos alheios ao domínio.
