# Example: migrate imperative UI without a rewrite

## Starting point

A ScreenGui contains many button scripts, each with its own event connections and direct calls to game systems. Several scripts update the same labels and visibility properties. The goal is to reduce coupling while preserving the existing Studio-authored layout.

## Staged migration

### Stage 1 — Inventory behavior
- List every button/event, property mutation, remote call and shared state variable.
- Record current visual and interaction behavior.
- Identify duplicate connections and scripts that run after the screen closes.
- Do not move or rename the visual tree yet.

### Stage 2 — Create one view adapter
- Resolve required child references from the existing ScreenGui.
- Validate required objects once.
- Expose narrow methods and user-intent signals.
- Keep the adapter free of game-domain rules and network calls.

### Stage 3 — Create a feature controller
- Move button event binding and screen state transitions into one controller.
- Inject the view adapter and existing service/client ports explicitly.
- Add one Destroy() method that disconnects owned connections.
- Keep existing remotes and data contracts unchanged.

### Stage 4 — Extract repeated components
- Extract only repeated controls/cards with genuinely shared behavior.
- Preserve the current visual templates; do not replace art/layout with code-generated instances unnecessarily.
- Define component ownership and cleanup.

### Stage 5 — Add layer/navigation management
- Register the feature with UIManager.
- Move global visibility and back/close policy into the manager.
- Do not let individual features change the visibility of unrelated screens.

### Stage 6 — Verify and remove old scripts
- Test all previous flows and error states.
- Test repeated open/close, respawn and PlayerGui recreation.
- Remove old scripts only after parity is verified.
- Record the new module dependency graph and rollback point.

## Migration guardrails

- One feature at a time.
- No remote contract change unless separately required.
- No new framework dependency as a prerequisite.
- No parallel legacy/new handlers for the same button.
- Keep a clear rollback path until Studio integration passes.
