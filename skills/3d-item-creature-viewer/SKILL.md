---
name: 3d-item-creature-viewer
version: 1.0.0
description: Build performant Roblox 3D item, equipment, character and creature viewers with ViewportFrame, WorldModel, camera framing/orbit, rig animation and lifecycle-safe rendering.
license: MIT
compatibility:
  - Roblox Studio
  - Luau
  - ViewportFrame and WorldModel engine APIs
entrypoint: SKILL.md
tags:
  - roblox
  - viewportframe
  - worldmodel
  - 3d-viewer
  - creature-viewer
  - item-preview
  - camera-orbit
  - animation
  - performance
references:
  - references/viewer-architecture.md
  - references/viewportframe-worldmodel.md
  - references/camera-framing-orbit-input.md
  - references/rigs-animation-materials.md
  - references/lifecycle-performance.md
  - references/asset-pipeline-and-compatibility.md
  - references/libraries-assets-and-inspiration.md
  - examples/README.md
  - examples/creature-inspection-viewer.md
  - examples/item-equipment-preview.md
  - examples/collection-card-strategy.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---

# 3D Item & Creature Viewer — Roblox Skill

## Purpose

Design isolated 3D presentation scenes inside Roblox UI for items, equipment, weapons, pets, creatures, eggs, character previews and collection inspection. The output defines the instance hierarchy, trusted model source, preview scene, camera framing, optional orbit/zoom, animation behavior, visual treatment, lifecycle and performance budget.

This skill owns the rendering and inspection layer. It does not own inventory ownership, item persistence, creature collection rules, rewards, hatch outcomes, trading, UI layout systems or physical world-space terminals.

## Activation

Activate when the task asks to:
- display, inspect, rotate, zoom, frame or animate a 3D model inside a ViewportFrame;
- create an item, equipment, weapon, pet, creature, egg or character viewer;
- implement camera orbit, drag rotation, zoom limits, reset view or fit-to-model framing;
- play idle, reveal, inspect, turntable or species-specific animations in a viewport;
- diagnose missing, cropped, incorrectly scaled, incorrectly oriented or incorrectly animated viewport models;
- optimize 3D previews in inventory cards, shops, collections, loadouts or character selection screens.

Do not activate as the primary specialist when:
- the request is about inventory data, item ownership, stack rules, equipment state, collection persistence, hatching outcomes or trading — use Game Inventory Architect;
- the request is a physical monitor, kiosk, terminal, SurfaceGui, BillboardGui or diegetic 3D hub — use 3D Interactive UI;
- the task is only TweenService choreography — use UI Motion Engine;
- the task is viewport-responsive layout, safe areas or device reflow — use Responsive UI Engineer;
- the task reconstructs a reference screenshot — use UI Reverse Engineering;
- the task designs the complete UI framework — use Roblox UI Architecture.

A combined task may use more than one specialist. Keep the contracts explicit: the inventory/collection domain supplies an authorized preview key and display state; this skill renders the selected model. A preview animation is presentation only and must never grant, consume, hatch, equip or mutate a gameplay item.

## Core decisions

1. Use ViewportFrame for 3D content inside a 2D UI. It renders with its own Camera assigned to CurrentCamera.
2. Use WorldModel when a rig needs correctly configured joints for animation or when viewport spatial queries are needed. Static, non-animated item previews may not need a WorldModel.
3. Keep the preview model isolated from the live gameplay model. Clone an approved display asset; never move the real world object into the UI scene.
4. Fit the camera from model bounds and viewport aspect ratio. Do not hardcode one distance for all species and item proportions.
5. Treat pivot, visual center, framing offset and model orientation as separate concerns.
6. Use AnimationController plus Animator for non-Humanoid rigs; use the existing Humanoid Animator for Humanoid rigs. Call Animator:LoadAnimation rather than deprecated AnimationController:LoadAnimation.
7. Treat rig compatibility as a contract: Motor6D rigs, Bone/skinned rigs and Humanoid rigs require verified joints, animation assets and permissions.
8. Keep orbit and zoom on the viewport camera, not by rewriting every model part each frame.
9. Create WorldModels only while the preview is active and destroy them when no longer in use. An invisible or disabled ViewportFrame is not a safe guarantee that its WorldModel has no cost.
10. Use one active animated preview where possible. Prefer static images or non-animated previews for large grids.
11. Validate the viewport's lighting and materials in Roblox Studio. ViewportFrame does not render shadows or post-processing and has documented material/SurfaceAppearance differences.
12. Keep all asset IDs and model resolution behind an approved catalog. Never accept arbitrary client-supplied paths, asset IDs or ModuleScripts.
13. Stop tracks, disconnect input/render connections, destroy temporary instances and clear references when the viewer closes or changes target.
14. Verify behavior on desktop and mobile, including touch gestures, device aspect ratios and low-end hardware.

## Required workflow

1. Classify the preview: static item, animated item, creature, humanoid avatar, egg, equipment assembly or multi-part display.
2. Inspect the model source and rig: BaseParts, MeshParts, Bones, Motor6Ds, welds, PrimaryPart/pivot, AnimationController/Humanoid, Animator, animations and asset permissions.
3. Decide whether a static ViewportFrame scene is sufficient or an animated WorldModel is required.
4. Define a trusted preview registry. Map a stable domain key to an approved local display Model and its optional animation set. Do not treat a client-provided Instance path as authority.
5. Clone only the selected display model. Disable gameplay scripts and unnecessary behavior; do not clone arbitrary live gameplay models with unknown descendants.
6. Create the viewport camera and assign CurrentCamera. Parent the static model to the ViewportFrame or the animated rig to a WorldModel under it.
7. Normalize the model's pivot and orientation without destroying its authored pose. Record per-model framing offsets only when bounding-box framing cannot represent the desired composition.
8. Compute fit using GetBoundingBox, viewport AbsoluteSize, aspect ratio and camera FieldOfView; consider Camera:ZoomToExtents for a bounding-box fit.
9. Add bounded mouse/touch/gamepad controls. Clamp pitch and zoom; provide reset and a way to cancel/close.
10. Load and play only compatible, permitted animations after the rig is in its active preview scene. Reuse tracks where possible; do not call LoadAnimation repeatedly to look up an existing track.
11. Configure Ambient, LightColor and LightDirection; use Sky cubemap only when it materially improves appearance and is tested.
12. Add lazy loading, a loading/error fallback and a single active preview policy for collection grids.
13. Define cleanup for close, item change, GUI destruction, respawn and cancellation.
14. Run deterministic evals, then test real rigs/materials/animations in Studio on desktop and mobile.

## Preview hierarchy patterns

Static item:
    ScreenGui
      ItemPanel
        PreviewViewport (ViewportFrame)
          PreviewCamera (Camera)
          StaticItemModel

Animated creature:
    ScreenGui
      CreaturePanel
        PreviewViewport (ViewportFrame)
          PreviewWorld (WorldModel)
            CreaturePreview (Model)
              AnimationController
                Animator
          PreviewCamera (Camera)

The camera may be parented under the ViewportFrame or another appropriate local container; the key contract is assigning it to ViewportFrame.CurrentCamera. Do not create a second camera controller that also writes the same camera.

## Roblox engine limitations

- ViewportFrame renders 3D objects inside its rectangular bounds; it is not a second Workspace.
- No shadows or post-processing effects are rendered.
- Neon and Glass materials render at the lowest quality.
- Nested GuiObjects are not supported as ordinary 3D scene content.
- Default viewport lighting differs from Workspace. SurfaceAppearance maps such as MetalnessMap can look different.
- A WorldModel provides limited physics/query and joint setup; its BaseParts are not physically simulated like Workspace parts.
- Camera instances inside ViewportFrames do not receive the same internal viewport-dimension updates as Workspace.CurrentCamera. Use ViewportFrame.AbsoluteSize for aspect calculations.
- WorldModels should exist only while needed. Do not leave dozens or hundreds of inactive WorldModels under a scrolling inventory.

## Architecture boundaries

- Game Inventory Architect owns which creature/item is owned, selected, equipped, stored, hatched or unlocked. This skill receives a safe preview key and display metadata.
- 3D Interactive UI owns physical world-space interfaces and camera/player presentation around SurfaceGui/BillboardGui stations.
- UI Motion Engine owns general UI transition choreography. This skill may use a small camera tween or model reveal, but should not redefine the motion system.
- Responsive UI Engineer owns viewport layout and device reflow. This skill reports the preview's minimum usable size and input capabilities.
- UI Reverse Engineering owns reference analysis and reconstruction; this skill implements the 3D preview portion after the visual specification exists.
- Roblox UI Architecture owns global UI composition and navigation, not model rendering internals.

## Roforge constraints

Roforge is an authoring/catalog application, not the Roblox runtime. Its current browser preview does not emulate ViewportFrame, WorldModel, Roblox camera projection, rig animation, engine lighting or asset permissions. Do not claim that an editor canvas preview validates the Roblox 3D result. Exported Luau and model hierarchies must be tested in Roblox Studio.

## Deliverables for non-trivial tasks

1. Model/rig compatibility report and trusted asset mapping.
2. Exact Explorer hierarchy and script placement.
3. ViewportFrame/WorldModel decision with rationale.
4. Camera fit/orbit/zoom math and input mapping.
5. Animation setup, track lifecycle and permission assumptions.
6. Lighting/material treatment and documented limitations.
7. Performance strategy for grids and inactive previews.
8. Cleanup/error states and device test matrix.
9. Asset provenance and license notes.
10. Studio verification status, including tests not performed.

## Acceptance criteria

- [ ] Preview uses an isolated approved model, never the live gameplay instance.
- [ ] Static versus animated scene choice is justified.
- [ ] Camera frames the complete visual model at supported aspect ratios.
- [ ] Orbit, zoom and reset are bounded and work with intended input devices.
- [ ] Rig type, joints, Animator and animation asset permissions are verified.
- [ ] Viewport lighting/material limitations are documented and tested.
- [ ] Inactive WorldModels and temporary models are removed.
- [ ] Collection grids do not instantiate and animate every model unnecessarily.
- [ ] Input/render connections and AnimationTracks are cleaned up.
- [ ] Domain state remains server-authoritative and separate from preview state.
- [ ] Desktop and mobile Studio tests are reported honestly.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill.
