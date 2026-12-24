# Example — floating contextual marker

Attach BillboardGui to an Attachment above an interactable world object. It faces each viewer's camera and presents a short title, status and one contextual action.

## Suggested hierarchy
```text
Workspace
└── InteractableModel
    └── MarkerAttachment (Attachment)

StarterGui
└── ContextMarker (BillboardGui)
    └── Root (Frame)
        ├── Title (TextLabel)
        ├── StatusIcon (ImageLabel)
        └── ActionButton (TextButton)
```

Client sets BillboardGui.Adornee to the current Attachment. BillboardGui and GuiButton Active are enabled when input is intended. Visibility is bounded by target validity, distance and game state. Action is validated server-side. On target removal/respawn, disconnect and rebind.

QA: test camera angles, distance, overlapping markers, touch/gamepad, target removal and occlusion.
