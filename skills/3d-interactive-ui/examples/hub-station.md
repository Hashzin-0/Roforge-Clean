# Example — Fixed 3D hub station with avatar presentation

## Goal

Build a hub view where a physical interface station occupies one side of the composition and the player's avatar remains visible beside it. The camera is fixed on the station and avatar. While the hub is open, the player cannot freely walk/run/jump, but the avatar can idle, look toward the screen, gesture and react to selections.

This is the preferred pattern for most fixed 3D hubs in this skill.

## Visual and spatial layout

- Place a console or terminal model in the 3D world.
- Give it a dedicated screen-face Part oriented toward the intended viewing direction.
- Attach a SurfaceGui to that face. The UI plane stays fixed to the console; it does not rotate toward the camera.
- Position the avatar to one side of the console with enough clearance for the full body and animation.
- Choose a camera CFrame that frames both the station's SurfaceGui and the avatar. The camera should not be placed exactly on the screen normal if that hides the avatar.
- Keep the station and avatar in a deliberate composition; test aspect ratios and mobile safe areas.

## Suggested instance hierarchy

```text
Workspace
└── HubScene
    ├── Station (Model)
    │   ├── Housing (Part / MeshPart)
    │   ├── ScreenFace (Part)
    │   └── InteractionPoint (Attachment)
    ├── AvatarStage (Part / Attachment)
    └── CameraAnchor (Part)
        (optional reference transform for the camera shot)

StarterGui
└── HubSurface (SurfaceGui)
    └── Root (Frame)
        ├── Header (TextLabel)
        ├── Content (Frame)
        └── ActionButtons (Frame)

StarterPlayer
└── StarterPlayerScripts
    ├── HubPresentationController (LocalScript)
    ├── HubMovementLock (ModuleScript or existing control service)
    └── HubAvatarPresentation (ModuleScript)

ReplicatedStorage
└── Remotes
    └── RequestHubAction (RemoteEvent)

ServerScriptService
└── HubActionService (Script)
```

The hierarchy is illustrative. Reuse the project's existing player controller, UI, remote and service architecture instead of duplicating them.

## Enter / active / exit

### Enter
- Validate the station and interaction eligibility.
- Capture camera state and current movement/rotation state.
- Acquire a movement-lock token from the existing controller.
- Set avatar facing and play the appropriate idle/arrival animation.
- Set CurrentCamera.CameraType to Scriptable and frame the screen and avatar.
- Show the SurfaceGui and enable the interaction input route.

### Active
- SurfaceGui remains fixed to ScreenFace.
- Scriptable camera remains owned by one hub presentation controller.
- Avatar locomotion is blocked, but idle, gestures and reactions remain available.
- Client updates visual selection state and sends only allowed action identifiers.
- Server validates permission, distance, cooldown, ownership, costs and reward rules.

### Exit
- Disable new requests and close the panel.
- Stop hub-only animation/tween work.
- Release the movement-lock token.
- Restore the captured camera and avatar-control state.
- Clean up connections and invalidate late asynchronous responses.

Handle death, respawn, station removal, player exit and cancellation through the same idempotent cleanup path.

## Important implementation notes

- SurfaceGui does not lock the camera or disable movement.
- CameraType.Scriptable does not disable movement.
- Humanoid.AutoRotate = false does not immobilize the character.
- Do not anchor the avatar as a generic substitute for a movement lock.
- If other systems can lock movement, use independent lock tokens or reference counting so closing the hub does not release another system's lock.
- Keep all rewards, purchases, equipment changes and other gameplay-critical operations server-authoritative.

## QA

- Verify the station and avatar both remain in frame on desktop and mobile.
- Verify the screen remains aligned to the station face.
- Verify walk/run/jump are blocked while idle and hub reaction animations still play.
- Verify the camera and movement state are restored after closing, death, respawn, cancellation and station destruction.
- Verify concurrent movement locks do not release each other.
- Verify invalid or forged remote requests are rejected by the server.
