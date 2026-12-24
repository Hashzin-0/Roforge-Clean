# Camera framing, orbit and input

## Fit-to-model

Start with Model:GetBoundingBox() to obtain a bounds CFrame and size. Use the viewport's AbsoluteSize for aspect ratio and Camera.FieldOfView for projection. Camera:ZoomToExtents(boundsCFrame, boundsSize) is an engine-provided option for fitting a bounding box; verify its framing in the target viewport and add margin for the intended composition.

A robust custom fit uses the model's bounding sphere or transformed bounding-box corners:
1. Validate viewport width/height are non-zero.
2. Compute aspect ratio from AbsoluteSize.X / AbsoluteSize.Y.
3. Account for vertical FieldOfView and the narrower horizontal/vertical axis.
4. Compute a safe camera distance from the bounds radius and half-FOV.
5. Aim at the visual center, not blindly at PrimaryPart.Position.
6. Add a bounded per-model framing offset for long tails, horns, wings or held weapons.
7. Recalculate only when model bounds, viewport aspect ratio or camera FOV changes.

GetBoundingBox is based on BaseParts. Bone deformation and animated accessories can extend outside the bind-pose bounds. Add margin or a curated framing profile for large motion arcs.

## Pivot normalization

Do not assume every imported Model has a useful PrimaryPart or centered pivot. Inspect Model:GetPivot(), GetBoundingBox and authored root orientation. Prefer a consistent authored pivot in Studio. If runtime normalization is needed, apply it to the preview clone only and preserve the source model.

Do not rotate every limb or BasePart per frame. Rotate the preview camera around a target point.

## Orbit model

Maintain target point (visual center), yaw, clamped pitch, distance with min/max bounds, camera offset and look-at target.

For an orbit update, compute the camera CFrame from yaw, pitch and distance, then point it at the target. Do not allow unlimited pitch that flips the camera or unbounded zoom that clips through the model.

## Input map

- Mouse: pointer drag rotates; wheel zooms.
- Touch: one-finger drag rotates; two-finger pinch zooms; tap can select controls.
- Gamepad: stick rotates with a dead zone and delta-time scaling; triggers or shoulder buttons zoom if needed.
- Keyboard: optional discrete orbit/zoom/reset controls.

Only bind input while the viewer is open and focused. Do not capture global input while a modal or another system owns focus. Use one input controller, support cancellation and disconnect every connection.

## Camera animation

Use TweenService for a finite reveal/inspection camera move when it is interruptible. Use a spring only when the product benefits from damped continuous response. A static preview should not run a RenderStepped loop. If continuous input requires a render binding, use one named binding and always unbind it on close.

## Avoid camera drift

Store a canonical yaw/pitch/distance state and derive CFrame from it. Do not repeatedly add incremental rotations to the previous camera CFrame, which can accumulate drift and make reset unreliable.
