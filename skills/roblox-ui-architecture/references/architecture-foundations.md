# Architecture foundations

## Start from the actual DataModel

Roblox UI architecture spans three distinct structures:
1. **Design-time hierarchy** in Studio: ScreenGuis, templates, Folders, scripts and ModuleScripts.
2. **Runtime hierarchy**: StarterGui content cloned into each player's PlayerGui, runtime-created instances and objects destroyed/recreated with player or character lifecycle.
3. **Code dependency graph**: modules, entry points, services, controllers, adapters and contracts.

Do not assume these structures are identical. A Folder in Explorer is organizational; it does not create a runtime boundary, security boundary or dependency rule by itself.

## Recommended responsibility layers

| Layer | Responsibility | Must not own |
|---|---|---|
| UI view/template | Visual hierarchy, layout, accessible labels and states | Gameplay authority, persistence or remote validation |
| Component | Reusable visual behavior with a narrow API | Whole-screen navigation or unrelated domain state |
| Feature controller/presenter | Bind view events to use cases and render read models | DataStore transactions or secret server logic |
| UI manager/router | Register, open, close, stack and visibility policy for layers | Feature-specific business rules |
| Client state adapter/store | View-local state and read models exposed to the UI | Authority over currency, inventory ownership or purchases |
| Client service adapter | Typed request/response interface to server endpoints | Permission decisions trusted by server |
| Server domain service | Validate, authorize and execute gameplay changes | Direct manipulation of local UI instances |

This is a logical separation, not a mandate to create one ModuleScript per row. Combine responsibilities when the system is small and split them when change frequency or testability justifies it.

## Architecture styles

### Studio-authored imperative
The UI tree is composed visually in Studio. A small controller binds references and updates only the properties that changed.

Use when screen count and state complexity are modest, visual iteration in Studio is primary and the tree is mostly stable. Risk: state transformations can become scattered. Centralize each screen's state transitions and avoid scripts on every button.

### Componentized imperative
Studio templates remain editable; reusable component constructors/controllers wrap repeated patterns; screen controllers own composition and state transitions. This is often the lowest-cost scaling step for an existing Studio-first project.

### Declarative/reactive
A UI framework describes the desired instance tree and binds properties to state. Use when dynamic lists/branches are numerous, state-to-view synchronization is a recurring source of defects, and the team accepts framework syntax and version maintenance.

### Hybrid
Keep complex art/layout templates authored in Studio, then use controllers or a single selected reactive framework to bind state and compose dynamic regions. A framework must not take over Instances that a separate controller also mutates.

## Decision process

Score real requirements, not fashion: number of screens and repeated patterns; frequency of dynamic list/conditional changes; amount of Studio visual editing; complexity of local and replicated state; team familiarity; dependency cost; lifecycle and test requirements.

Start with the simplest sufficient style. Revisit when duplicated state, repeated templates, difficult transitions or fragile lifecycle become measurable problems.

## Dependency direction

Prefer feature view → feature controller/presenter contract; controller → client port/service adapter; shared UI primitives → no feature-specific dependencies; navigation manager → layer interface, not concrete feature internals; server domain service → domain/repository dependencies, never PlayerGui.

Avoid cyclic require chains, UI components requiring the entire game service graph, feature A mutating feature B's private GUI, hidden side effects during require, and global mutable state with no explicit owner.

## ModuleScript semantics

A ModuleScript is cached per Luau environment: later require calls return the same returned reference in that environment. Client and server do not share one in-memory module instance. This can support intentional client-local singletons, but mutable module state is not replicated and must not be treated as shared cross-server/client state.

Do not put server secrets and client-facing APIs in the same replicated ModuleScript. A module under ReplicatedStorage is visible to clients; treat its code and contents as public.
