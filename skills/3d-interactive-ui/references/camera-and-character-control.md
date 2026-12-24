# Hub camera, character control and presentation lifecycle

A common 3D hub composition places a fixed SurfaceGui station on one side of the frame and the player's avatar beside it. The camera frames both. The avatar cannot freely walk/run while the hub is active, but can remain visible and play idle, gesture, reaction and interaction animations.

This behavior is a coordinated presentation mode, not a feature of SurfaceGui or CameraType alone.

## Independent responsibilities

| System | Owns |
|---|---|
| SurfaceGui | Drawing GuiObjects on a fixed BasePart face |
| BillboardGui | Drawing GuiObjects at a world anchor while facing the camera |
| Camera controller | Camera position, orientation, field of view and scripted presentation |
| Character movement controller | Permission to walk/run/jump and movement input |
| Character presentation | Avatar facing, idle/gesture/reaction animation and pose |
| Hub state controller | Enter/exit lifecycle and coordination of the systems above |

## Recommended hub sequence

### Enter

1. Validate that the hub station exists and the player is allowed to use it.
2. Capture the previous camera state: CameraType, CameraSubject, CFrame, FieldOfView and any other properties the project changes.
3. Capture the prior movement/controller state and Humanoid.AutoRotate. Do not assume their defaults.
4. Resolve the station screen-face Part and avatar's current character/Humanoid.
5. Enable the hub's movement lock through the existing player-control system. Block locomotion intentionally; do not anchor the character as a generic shortcut.
6. Set the desired avatar facing/pose independently. Keep the Humanoid and Animator able to play the required idle and interaction animations.
7. Set CurrentCamera.CameraType to Scriptable and tween or assign CFrame to a deliberate shot that frames both the SurfaceGui screen and avatar. Update Camera.Focus to a relevant point in the composition.
8. Show the SurfaceGui interaction state and enable the station's input route.

### During interaction

- The camera controller owns the scripted camera composition while the hub is active.
- The character controller owns the movement lock; do not rely on camera state to block movement.
- The avatar presentation controller may play idle, look-at-screen, gesture, confirm, deny or reaction animations.
- The SurfaceGui remains physically fixed to its station face. It does not rotate toward the camera.
- The client presents UI state and sends bounded action requests; the server validates gameplay-critical operations.
- Avoid competing scripts writing CurrentCamera.CFrame or movement controls simultaneously. Use one owner/coordinator for the active hub mode.

### Exit

1. Close or disable the active panel and reject new UI requests for the closing session.
2. Cancel camera tweens and hub-specific animation tracks; return the avatar to its normal animation/controller state.
3. Release the movement lock and restore the previous movement permissions and AutoRotate state.
4. Restore the captured camera mode/subject and relevant camera properties. Coordinate with other camera systems instead of overwriting their state.
5. Disconnect hub-only events and invalidate late responses using a session token.

Also handle character death/respawn, station destruction, player leaving, cancellation and unexpected script teardown. Restoration must be idempotent and must not unlock movement if another independent system still owns a movement lock.

## Scriptable camera

A client can access `workspace.CurrentCamera`. For a fully scripted composition, set its CameraType to `Enum.CameraType.Scriptable` and control CFrame. When Scriptable, the default camera scripts no longer update CFrame. Update Camera.Focus appropriately while the scripted camera is active.

Illustrative camera-only pattern:

```lua
local camera = workspace.CurrentCamera
local previous = {
    type = camera.CameraType,
    subject = camera.CameraSubject,
    cframe = camera.CFrame,
    fieldOfView = camera.FieldOfView,
}

camera.CameraType = Enum.CameraType.Scriptable
camera.CFrame = CFrame.lookAt(cameraPosition, compositionTarget)
camera.Focus = CFrame.new(compositionTarget)

-- Restore from the captured values when the hub exits.
camera.CameraType = previous.type
camera.CameraSubject = previous.subject
camera.CFrame = previous.cframe
camera.FieldOfView = previous.fieldOfView
```

This snippet only demonstrates camera ownership. It does not create a SurfaceGui, disable movement or orient the avatar. A production controller must also handle CurrentCamera replacement, respawn, cancellation, tween cleanup and Focus updates. Avoid competing camera scripts.

## Movement lock vs character rotation

- `Humanoid.AutoRotate = false` stops automatic facing toward movement direction; it does **not** immobilize the Humanoid.
- A movement lock must be implemented through the game's existing controls/controller or a purpose-built lock service with explicit ownership and restoration.
- Prefer a lock-token/ref-count approach if more than one system can disable movement. One panel closing must not release a lock still owned by another system.
- Do not assume setting WalkSpeed to zero alone blocks every movement mode; consider jump, other control paths, custom controllers and external forces.
- Avoid anchoring the whole character as a generic lock. It can disrupt physics, animation and network behavior.
- The movement lock should suppress locomotion input while allowing Animator tracks for idle, gestures and hub reactions to play.
- Facing the station is a separate orientation action; do not infer it from the SurfaceGui or camera.

## Acceptance tests

- The camera frames both the SurfaceGui station and avatar at the intended composition.
- The SurfaceGui remains fixed to its physical face; it does not rotate to face the camera.
- The avatar cannot walk/run/jump while the hub lock is active, but can play required idle/gesture/reaction animations.
- Closing the hub restores the prior camera and movement states.
- Two overlapping movement locks do not unlock each other prematurely.
- Respawn, death, target destruction, cancellation and player exit restore state and clean up connections/tweens.
- A BillboardGui comparison remains camera-facing as the viewer moves.

## Official references

- [Roblox — Customize the camera](https://create.roblox.com/docs/workspace/camera)
- [CameraType](https://create.roblox.com/docs/reference/engine/enums/CameraType)
- [Camera API](https://create.roblox.com/docs/reference/engine/classes/Camera)
- [Humanoid — AutoRotate](https://create.roblox.com/docs/reference/engine/classes/Humanoid)
- [In-experience UI containers](https://create.roblox.com/docs/ui/in-experience-containers)
