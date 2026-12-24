# ViewportFrame and WorldModel

ViewportFrame is a GuiObject that renders 3D content inside a 2D UI region. Assign a Camera to CurrentCamera. It can show static models, turntable-style rotation or a model controlled by a local camera.

WorldModel extends limited world-query/joint behavior inside a ViewportFrame. Roblox documents that Humanoid characters placed in it have their joints set up correctly for animation, and BaseParts can be animated and queried. Parts are not physically simulated like Workspace parts.

## Choose the lightest scene

- Static, non-animated item: ViewportFrame + Camera + approved static Model. A WorldModel is not automatically required.
- Animated creature or humanoid: ViewportFrame + Camera + WorldModel + rig + Animator.
- Spatial queries within preview: WorldModel only if the query is actually needed.
- A live gameplay model: never reparent it. Clone a display asset.

## Camera ownership

Each ViewportFrame should have one camera controller. Assign the camera to CurrentCamera and update only that camera for orbit/zoom. Avoid moving every BasePart each frame to simulate rotation.

Use ViewportFrame.AbsoluteSize to compute aspect ratio. ViewportFrame Camera viewport dimensions are not updated like Workspace.CurrentCamera; do not use Camera.ViewportSize as a pixel measurement for the preview.

## Important engine caveats

- WorldModel does not provide full Workspace physics.
- WorldModel should be created only while the preview is visible/active and deleted when no longer used. The current official documentation includes this warning.
- Do not assume Visible=false, Enabled=false, off-screen clipping or an empty WorldModel removes its processing cost.
- ViewportFrame does not render shadows or post-processing effects.
- Neon and Glass have reduced rendering quality.
- Nested GuiObjects are not supported as ordinary scene contents.
- Default viewport lighting can make SurfaceAppearance metalness response differ from Workspace.

## Construction order

1. Create the ViewportFrame and local Camera.
2. Assign CurrentCamera.
3. If animation is required, create WorldModel under the ViewportFrame.
4. Clone and parent the approved display model.
5. Validate root, joints and Animator hierarchy.
6. Load animations only after the rig is in the active scene.
7. Fit the camera and apply lighting.
8. Bind input only while the viewer is active.
9. On close, stop tracks and disconnect input before destroying the WorldModel and model clone.

## Avoid

- One WorldModel per inventory cell for hundreds of items.
- Leaving empty WorldModels under hidden tabs.
- Creating a WorldModel for static images or simple static models without a reason.
- Using the live gameplay model as the preview clone.
- Assuming ViewportFrame appearance is identical to Workspace.
