# Example — Holographic terminal

A physical console body anchors the experience. A recessed display plane hosts the UI. Thin emissive trim and restrained particles imply projection. The display uses SurfaceGui facing the player approach direction. Complex confirmation opens a ScreenGui modal while the terminal remains visible.

## Suggested hierarchy
```text
Workspace
└── TerminalModel
    ├── Housing (Model)
    │   ├── Body (Part)
    │   ├── ScreenFace (Part)
    │   ├── Trim (MeshPart)
    │   └── InteractionAttachment (Attachment)
    └── ServerInteraction (Script)

ReplicatedStorage
└── Remotes
    └── RequestTerminalAction (RemoteEvent)

StarterGui
└── TerminalSurface (SurfaceGui, Adornee set at runtime)
    └── Root (Frame)
        ├── Header (TextLabel)
        ├── Status (TextLabel)
        ├── ActionList (Frame)
        └── ActionButton (TextButton)

StarterPlayer
└── StarterPlayerScripts
    └── TerminalClient (LocalScript)
```

## Interaction contract
- Client attaches SurfaceGui to PlayerGui and points Adornee to ScreenFace.
- ScreenFace.CanQuery must be true for interactive SurfaceGui controls.
- Client sends only an allowed action identifier and terminal reference.
- Server verifies target identity, distance, enabled state, permissions and cooldown.
- Server returns structured result; UI shows pending/success/error.

States: Offline → Available → Pending → Complete / Failed.

QA: test front face, oblique angles, target destruction, leaving range, mobile touch and multiplayer. Verify invalid-distance and tampered-payload requests are rejected.
