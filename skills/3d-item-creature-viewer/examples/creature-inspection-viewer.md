# Example: animated creature inspection viewer

## Explorer hierarchy

    ReplicatedStorage
      PreviewAssets
        Creatures
          Creature_A (Model)
            RootPart
            MeshParts and joints
            AnimationController
              Animator
            Animations
              Idle (Animation)
              Inspect (Animation)

    StarterGui
      CreatureViewer (ScreenGui)
        Panel
          PreviewViewport (ViewportFrame)
            PreviewCamera (Camera)
            PreviewWorld (WorldModel) -- create only while open
              CreaturePreview (Model)
          RotateHint (TextLabel)
          ResetButton (TextButton)
          CloseButton (TextButton)

## Flow

1. Game Inventory Architect or the collection service provides an authorized previewKey and display metadata.
2. The client checks previewKey against a local allowlist and resolves an approved display model from PreviewAssets.
3. Clone the display model; do not clone the live Workspace companion.
4. Create WorldModel under PreviewViewport and parent the clone to it.
5. Validate that the model has the expected rig and AnimationController/Animator.
6. Load Idle once and play it; load Inspect only when the user selects the inspect action.
7. Fit camera from GetBoundingBox and PreviewViewport.AbsoluteSize.
8. Bind mouse/touch/gamepad input while the panel is open.
9. On close or selection change, stop tracks, disconnect input, destroy PreviewWorld and clone.

## Animation notes

The animation is not a hatch roll or collection reward. The server must already have committed the creature ownership/result. This viewer only presents a model and can be closed at any time without changing the game state.

## Failure handling

- Missing model: show a static silhouette or fallback image.
- Missing animation: keep the model static and report the unavailable animation.
- Permission failure: do not retry indefinitely; use the fallback.
- Rapid selection changes: discard stale load results with a generation token.
