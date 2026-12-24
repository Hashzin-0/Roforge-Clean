# Interactive UI Behavior checklist

## Discovery
- [ ] Read project-local instructions and classify the actual UI/input architecture.
- [ ] Identify controls, input modes, current state source, remotes and lifecycle.
- [ ] Confirm API availability and exact class/property support in target Studio.
- [ ] Separate local presentation from server-authoritative actions.

## Contract and state
- [ ] Every control has a semantic action identifier.
- [ ] Activation source, accepted inputs and payload are explicit.
- [ ] Availability, focus/pointer state, gesture state and async request state are modeled separately.
- [ ] Repeat, double activation, debounce and re-entry rules are defined.
- [ ] Hidden, disabled, busy, selected and modal-blocked states have clear precedence.
- [ ] Cancel and error outcomes return to a valid state.

## Input and navigation
- [ ] GuiButton.Activated is used for ordinary cross-input button activation.
- [ ] Secondary activation is handled intentionally where required.
- [ ] Touch does not depend on MouseEnter/MouseLeave.
- [ ] Gamepad/keyboard selection and focus restoration are tested.
- [ ] Input Action System contexts/bindings are used where contextual hardware actions justify them.
- [ ] Legacy ContextActionService use has a documented reason.
- [ ] Input is not consumed globally without an explicit conflict policy.

## Gestures
- [ ] UIDragDetector is evaluated before custom pointer tracking.
- [ ] Drag axis, bounds, scale/offset behavior and cancellation are defined.
- [ ] Slider range, quantization, live update and commit behavior are explicit.
- [ ] Drop target validation is distinct from drag movement.
- [ ] Multi-touch and simultaneous pointer behavior are considered.

## Async and authority
- [ ] Repeated requests cannot create duplicate effects.
- [ ] Late responses cannot overwrite newer UI state.
- [ ] Pending, success, error and cancellation are distinct.
- [ ] Client-side state never proves purchase/reward/ownership success.
- [ ] Server validates permissions, costs, ownership, cooldowns and request bounds.

## Lifecycle and quality
- [ ] Connections, bindings, tasks and temporary Instances have owners.
- [ ] Destroy/deactivate restores input contexts and focus where appropriate.
- [ ] Reopening the UI does not duplicate handlers.
- [ ] Reduced-motion and non-animated fallback remain understandable.
- [ ] Keyboard, mouse, touch and gamepad paths are tested where supported.
- [ ] Studio/client-server tests and limitations are recorded.
