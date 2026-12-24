# Testing, accessibility and performance

## Test at the correct layer

| Layer | Test target |
|---|---|
| Pure unit | navigation stack, route transitions, reducers, selectors, state mapping and validation |
| Component | props, events, disabled/loading/error states and cleanup |
| Controller | user intent → port invocation → view state; fake ports only in isolated tests |
| Contract | request/response schema, error normalization and remote direction |
| Studio integration | PlayerGui cloning, ScreenGui ResetOnSpawn, focus, input, respawn and multi-client behavior |
| Runtime/performance | open/close cycles, large lists, memory, connections and frame-time impact |

Do not use mocks to claim that Roblox runtime behavior was tested. Unit tests may isolate external dependencies, but integration must exercise the real boundary.

## Navigation and lifecycle regression cases

- Open the same route twice under each defined duplicate policy.
- Open A → B → Back; verify A returns with intended state.
- Replace A with B; verify Back does not reopen A if replacement semantics say so.
- Close a non-top route and verify stack integrity.
- Open a modal over a menu; verify only the intended top layer accepts input.
- Open/close repeatedly; verify connection count does not grow.
- Respawn and recreate PlayerGui; verify bindings target the current instances.
- Trigger a late response after close; verify it cannot update a destroyed view.

## Accessibility and input

- Use Activated where it provides cross-input button activation.
- Ensure meaningful TextLabel/GuiButton labels and clear focus behavior.
- Support gamepad focus and touch where the game supports them.
- Do not communicate state only through color, hover or motion.
- Respect reduced-motion preferences and provide a non-animated state.
- Detailed viewport/safe-area/input-device adaptation belongs to Responsive UI Engineer; this Skill owns architecture-level focus and state contracts.

## Performance

Avoid a global heartbeat/render-step loop for static UI; virtualize or page large dynamic collections when justified by measured cost; reuse stable components/templates when creation cost is significant, but do not retain unbounded hidden screens; disconnect observers and signals when a feature is inactive or destroyed; avoid repeated full-tree reconstruction for small property changes unless the selected framework manages it efficiently; profile on lower-end target devices and with representative list sizes.

## Evidence in delivery

Report exactly which tests ran, the Studio modes/devices covered, and which behaviors remain unverified. Static lint/typecheck cannot validate focus behavior, replication, input or GUI rendering in the engine.
