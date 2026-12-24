# Button states and activation

## Native activation
Use GuiButton.Activated for ordinary TextButton/ImageButton actions. It is the multi-platform press-and-release event for mouse, touch and selected gamepad navigation. The signal supplies InputObject and clickCount. The first clickCount is zero; subsequent rapid activations increment it.

Use MouseButton1Click only when a mouse-specific behavior is intentional. It does not represent touch or gamepad activation. MouseEnter/MouseLeave are pointer-only events.

GuiButton.SecondaryActivated is the native secondary activation path. Documented input cases include right mouse activation, touch long press, gamepad R3 and keyboard Alt+Enter in UI navigation mode. Verify target-platform behavior in Studio.

## Semantic state versus visual state
Keep logical flags separate:
- enabled: action may be accepted;
- selected/toggled: persistent choice state;
- focused: current keyboard/gamepad navigation target;
- hovered: pointer is over the control;
- pressed: activation is currently being held;
- busy: action is in progress;
- invalid: current selection/input fails local validation.

A toggle's selected value is not the same as a momentary pressed state. Hover is not gameplay selection.

## One-shot request policy
1. Ignore activation while hidden, disabled, blocked or already pending.
2. Validate local payload shape and view context.
3. Move action status to Pending before yielding or invoking a remote.
4. Send one request with a stable correlation ID when the server contract supports it.
5. Accept only the matching response.
6. Transition to Succeeded or Failed; do not infer success from local animation.
7. Clear transient state on close/destroy and ignore late responses.

## Double activation
Use clickCount only when the product defines a distinct double-activation action. Otherwise treat each Activated event as one activation and let the controller's concurrency policy decide whether rapid repeats are ignored, queued or intentionally repeated.

Do not use arbitrary debounce windows to hide duplicate signal wiring. Find and remove duplicate connections first.

## Disabled and busy
Use GuiObject.Interactable to prevent interaction where appropriate, and GuiButton.AutoButtonColor only for built-in color behavior. Use explicit state to communicate why a control is unavailable. Interactable and Selectable are different concerns.

Do not disable all controls because one unrelated request is pending. Busy scope should match the action's consistency boundary.
