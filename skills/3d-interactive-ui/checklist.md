# 3D Interactive UI — QA checklist

## Architecture
- [ ] Container selected by spatial behavior, not appearance.
- [ ] Physical hub stations default to fixed-face SurfaceGui unless a specific requirement justifies another container.
- [ ] SurfaceGui is used for a fixed physical face; BillboardGui is used for a camera-facing floating interface.
- [ ] Camera control, movement lock and character rotation are treated as independent systems.
- [ ] Hub camera composition frames both station and avatar.
- [ ] Hierarchy and script placement documented.
- [ ] Existing project conventions, remotes and data services reused.
- [ ] Client/server ownership documented.

## Spatial behavior
- [ ] Panel scale tested in studs and at expected distances.
- [ ] Front face, orientation, pivot and approach direction are correct.
- [ ] SurfaceGui remains aligned with its part face at oblique camera angles.
- [ ] BillboardGui turns toward the camera while staying at its world anchor.
- [ ] Oblique camera angles and occlusion tested.
- [ ] MaxDistance, AlwaysOnTop, LightInfluence, Brightness and offsets intentional.
- [ ] Text and controls remain readable.

## Hub camera and character presentation
- [ ] Scriptable camera frames the station and avatar together.
- [ ] Camera state is captured and restored rather than reset to assumed defaults.
- [ ] Movement lock blocks walk/run/jump as intended.
- [ ] Idle, gesture and reaction animations remain available while locomotion is locked.
- [ ] Humanoid.AutoRotate is not mistaken for a movement lock.
- [ ] Avatar facing is controlled independently if required.
- [ ] Multiple movement locks cannot release each other prematurely.
- [ ] Camera, movement, orientation and animation state are restored on close, respawn, cancellation and target removal.
- [ ] Character is not anchored as a generic shortcut.

## Interaction
- [ ] SurfaceGui interactive input uses documented PlayerGui/Adornee setup.
- [ ] SurfaceGui target BasePart CanQuery is enabled.
- [ ] BillboardGui and GuiButton Active are enabled when required.
- [ ] Touch and gamepad paths implemented where supported.
- [ ] No action relies exclusively on hover.
- [ ] Pending, disabled, success and error states exist.
- [ ] Server validates distance, ownership, permissions, cooldown and value.

## ViewportFrame
- [ ] CurrentCamera assigned.
- [ ] WorldModel and preview clone scoped to the viewer.
- [ ] Camera frames model bounds, accessories and proportions.
- [ ] Materials and lighting limitations tested.
- [ ] Rotation/zoom bounded and controllable.
- [ ] Model, camera, tracks and connections cleaned up.

## Performance and lifecycle
- [ ] No per-element RenderStepped connections.
- [ ] Static content is event-driven.
- [ ] Hidden/out-of-range effects paused.
- [ ] Temporary instances destroyed.
- [ ] Camera and input state restored.
- [ ] Multiplayer and device tests completed or explicitly marked pending.

## Delivery
- [ ] Inspiration sources and licenses documented.
- [ ] No third-party artwork/code copied without permission.
- [ ] Generated Luau reviewed and Studio-tested.
- [ ] Preview limitations and unverified behaviors disclosed.
