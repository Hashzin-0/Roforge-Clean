# QA checklist — 3D Item & Creature Viewer

## Scope and model source
- [ ] Is this a 2D UI preview rather than a physical world-space UI?
- [ ] Does the selected item/creature key resolve through an approved local catalog?
- [ ] Is the preview model separate from the live gameplay model?
- [ ] Were all scripts, prompts, sounds, constraints and descendants reviewed before cloning?
- [ ] Is the model's asset permission and license recorded?

## Rig and animation
- [ ] Is the rig static, Motor6D, Bone/skinned, Humanoid or custom?
- [ ] Are joints, root, pivot and model orientation valid?
- [ ] Is the correct Humanoid Animator or AnimationController/Animator present?
- [ ] Are animation IDs published, permitted for this experience and compatible with this rig?
- [ ] Are tracks loaded once/reused and stopped on cleanup?
- [ ] Are animation states presentation-only and not a gameplay authority?

## Viewport and camera
- [ ] Is a ViewportFrame used with an explicit CurrentCamera?
- [ ] Is WorldModel used only when animation or spatial queries require it?
- [ ] Does camera fit account for GetBoundingBox, aspect ratio and FieldOfView?
- [ ] Are ears, wings, tails, weapons and accessories visible during animation?
- [ ] Are pivot offsets and visual center handled?
- [ ] Are orbit pitch and zoom bounded with reset?
- [ ] Are touch, mouse and gamepad paths deliberate?

## Appearance
- [ ] Are Ambient, LightColor and LightDirection tuned?
- [ ] Are SurfaceAppearance maps tested in the actual viewport?
- [ ] Are missing shadows, post-processing and Neon/Glass limitations documented?
- [ ] Is the model readable on mobile and small cards?

## Performance and cleanup
- [ ] Is the number of simultaneous ViewportFrames/WorldModels bounded?
- [ ] Are large collection grids using static thumbnails or lazy selected previews?
- [ ] Are inactive WorldModels destroyed rather than merely hidden?
- [ ] Are ContentProvider preloads limited to essential assets?
- [ ] Are RenderStep/input connections disconnected?
- [ ] Are temporary models, cameras, Animation instances and tracks cleaned?
- [ ] Are loading, missing asset, failed animation and close-mid-load states handled?

## Validation
- [ ] Package validator and evals pass.
- [ ] Studio play test confirms static model rendering.
- [ ] Studio play test confirms animated rig rendering.
- [ ] Desktop mouse drag/scroll and mobile touch gestures tested.
- [ ] Performance profiled with the intended grid size and target device.
- [ ] Untested behavior is reported as unverified.
