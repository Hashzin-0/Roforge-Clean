# Interaction, hit testing and lifecycle

## SurfaceGui input
- Put interactive SurfaceGui in PlayerGui (commonly cloned from StarterGui) and set Adornee to the target BasePart for the PlayerGui arrangement.
- Ensure target BasePart.CanQuery is true; Roblox documents this as required for interactive SurfaceGui input.
- Set correct Face and verify the part orientation indicator.
- Test pointer/touch on the intended face and at oblique angles.

## BillboardGui input
- Parent interactive BillboardGui to PlayerGui (typically via StarterGui) and set Adornee to a BasePart or Attachment.
- Set BillboardGui.Active = true and GuiButton.Active = true for clickable buttons.
- Ensure Adornee remains valid across respawn/destruction.
- Apply distance/visibility rules and clean up removed targets.

## Physical interaction alternatives
- ProximityPrompt for contextual approach interactions and multi-input activation.
- ClickDetector only when its behavior fits.
- Raycasts for custom selection; filter local character and irrelevant objects.
- Mobile requires a touch target or prompt; gamepad requires focus order and selection feedback.
- Avoid invisible giant hitboxes intercepting unrelated interactions.

## State machine
Closed -> Opening -> Ready -> Submitting -> Success | Error -> Closing.
Prevent duplicate requests while Submitting. Provide cancellation/timeout where appropriate.

## Input feedback
Provide idle, focus/hover, pressed, disabled, pending and success/error states. Do not rely only on color.

## Cleanup
On close, target removal, respawn or screen replacement: disconnect RBXScriptConnections; cancel tweens and stop tracks; stop RenderStepped/Heartbeat work; restore CurrentCamera, CameraType, CameraSubject, mouse behavior and input bindings; destroy cloned models/temporary WorldModels; clear destroyed references; ignore stale responses using session tokens.

Never leave a RenderStepped connection running after the panel closes.
