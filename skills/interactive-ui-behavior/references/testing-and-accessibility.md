# Testing and accessibility

## Test matrix
| Dimension | Cases |
|---|---|
| Activation | single, rapid repeated, double-click policy, press then leave, release outside |
| State | enabled, disabled, hidden, busy, selected, invalid, modal-blocked |
| Lifecycle | open/close repeatedly, destroy during press, destroy during pending request, respawn |
| Input | mouse, keyboard, touch, gamepad, hybrid device changes |
| Focus | entry, directional movement, focus loss, close restoration, covered controls |
| Gestures | drag start/continue/end, cancel, boundary, snap, valid/invalid drop, multi-touch |
| Async | success, server rejection, timeout, late response, duplicate response, stale request |
| Accessibility | visible focus, no hover-only action, clear text, non-motion feedback, reduced motion |

Use Roblox Studio playtest and device/controller emulation where applicable. Record actual engine version and input devices tested. A web preview cannot prove Roblox hit-testing or input behavior.

## Accessibility requirements
- Every important action needs a non-hover route.
- Keyboard/gamepad focus must be visible and predictable.
- Touch targets and gesture alternatives must fit the supported device experience; responsive sizing is owned by Responsive UI Engineer.
- State must not be communicated by color alone.
- Pending and failure feedback must be understandable without animation or sound.
- Respect GuiService.ReducedMotionEnabled through stable semantic states and a no-motion fallback.
- Preserve text labels, focus order and navigation after dynamic updates.
- Do not trap focus in a non-modal view or allow it to escape a blocking modal.

## Evidence reporting
Report static checks/code review separately from Studio tests, client/server and multi-client tests, devices/input methods covered, and unresolved engine-version/platform behavior.
