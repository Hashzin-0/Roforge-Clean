# Example — 3D collection viewer

A collection panel uses ViewportFrame for the selected creature/item. The preview occupies a dedicated stage with consistent camera angle, neutral background and controlled lighting.

## Suggested hierarchy
```text
ScreenGui
└── CollectionPanel
    ├── ItemGrid
    │   └── ItemButton × N
    └── DetailPanel
        ├── PreviewViewport (ViewportFrame)
        │   ├── WorldModel
        │   │   └── PreviewModel
        │   └── PreviewCamera (Camera)
        ├── ItemName (TextLabel)
        ├── ItemStats (Frame)
        ├── RotateLeft (ImageButton)
        ├── RotateRight (ImageButton)
        ├── ResetView (ImageButton)
        └── EquipButton (TextButton)
```

Selecting an item loads only that model into WorldModel. Camera frames it from bounding-box dimensions and species-specific offset. Rotation is bounded and supports drag/touch and explicit buttons. Equip is a server request; preview never grants ownership. Close/item-change stops tracks, clears references and removes the old clone.

QA: test tiny/oversized models, unusual pivots, accessories, animated rigs, mobile drag, rapid selection changes and missing assets.
