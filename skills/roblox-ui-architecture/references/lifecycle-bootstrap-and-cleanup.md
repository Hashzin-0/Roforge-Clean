# Bootstrap, lifecycle and cleanup

## Deterministic bootstrap

A client bootstrap should:
1. obtain the current LocalPlayer and PlayerGui;
2. resolve required shared contracts and dependencies;
3. construct the UI manager and feature controllers;
4. register layers and bind view adapters;
5. start controllers in dependency order;
6. expose a readiness signal only after required initialization succeeds;
7. tear down on the owning player/session lifecycle.

Use one entry point when deterministic ordering and dependency passing improve the project. Multiple entry points are valid when isolation, parallel startup or independent systems matter. Roblox's Plant reference discusses both trade-offs.

Do not put side effects in module top-level require code. Keep module loading declarative; perform connections and Instance creation in explicit new, Init or Start calls.

## Lifecycle scopes

Every resource needs one owner: RBXScriptConnection; UserInputService / ContextActionService binding; property and attribute subscriptions; tween and animation task; render-step binding; spawned task/coroutine; dynamically created GuiObject; reactive effect, observer or state scope; temporary reference to PlayerGui/Character.

A feature/controller Destroy() should disconnect subscriptions, cancel owned work, destroy owned Instances and clear references. It must not destroy shared templates, PlayerGui itself or resources owned by another system.

## Open/close is not necessarily construct/destroy

Choose one policy per layer:
- **Persistent mount:** construct once, hide/show; retain state intentionally.
- **On-demand mount:** construct when opened, clean up when closed.
- **Hybrid:** retain expensive data/model state while recreating transient view components.

Document memory and state trade-offs. A hidden ScreenGui with active loops and event connections is not inactive. Stop polling and expensive work when the view is hidden.

## Player and character lifecycle

- StarterGui templates are cloned to PlayerGui; resolve the live PlayerGui rather than assuming an old reference remains valid.
- Handle CharacterAdded/CharacterRemoving separately from PlayerGui lifetime.
- Rebind character-dependent UI when the character changes.
- Do not assume UI controllers are restarted exactly once after respawn.
- Handle player leaving, UI root destruction and repeated mount/unmount without duplicate connections.
- Test ResetOnSpawn behavior of each ScreenGui according to the intended persistence.

## Cleanup patterns

Plain Luau can use a small owned-connection/resource list. A cleanup library or framework scope can help when the project already uses it. Fusion 0.3 uses scopes and cleanup; Vide and Charm have lifecycle/cleanup patterns of their own. Follow the selected library's versioned documentation.

Avoid permanent global connections created by every screen open; untracked task.spawn loops; RunService connections not disconnected on teardown; Destroy() on an Instance not owned by the module; using Debris as a substitute for explicit controller lifecycle; and assuming garbage collection disconnects RBXScriptConnections.
