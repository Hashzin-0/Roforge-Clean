# Example: static item and equipment preview

## Explorer hierarchy

    ScreenGui
      EquipmentPanel
        PreviewViewport (ViewportFrame)
          PreviewCamera (Camera)
          EquipmentDisplay (Model)
        RotateHint
        ResetButton

A static sword, armor piece or tool display does not need an Animator or WorldModel unless it has a real animated rig or requires viewport spatial queries.

## Construction

1. Resolve a trusted preview key to an approved static display Model.
2. Clone it and remove scripts, prompts, sounds and unrelated descendants from the preview clone.
3. Parent the clone to the ViewportFrame.
4. Set a canonical preview pivot/orientation on the clone.
5. Use GetBoundingBox to calculate the center and size.
6. Use Camera:ZoomToExtents or a custom FOV/aspect fit to frame the object.
7. Configure Ambient, LightColor and LightDirection.
8. Rotate the camera around a stable target for turntable inspection.
9. Destroy the clone and camera when the preview is replaced or closed.

## Equipment assembly

For a complete loadout, compose a display-only rig from approved visual components. Do not use actual equipped Tool instances as the ownership record. If attachment offsets or body scale matter, derive them from the trusted equipment definition and a display rig profile.
