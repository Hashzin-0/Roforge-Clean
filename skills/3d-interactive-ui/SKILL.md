---
name: 3d-interactive-ui
version: 1.0.3
description: Design Roblox 3D hubs and spatial interfaces, preferring fixed-face SurfaceGui stations with Scriptable camera framing and separately managed avatar controls, plus camera-facing BillboardGui and ViewportFrame workflows.
license: MIT
compatibility:
  - Roblox Studio
  - Luau
  - Roforge UI document schema 1.0 (partial preview support)
tags:
  - roblox
  - ui
  - 3d
  - interactive
  - diegetic-ui
  - surfacegui
  - billboardgui
  - camera-control
entrypoint: SKILL.md
references:
  - references/container-selection.md
  - references/spatial-composition.md
  - references/interaction-and-input.md
  - references/camera-and-character-control.md
  - references/viewportframe-workflows.md
  - references/animation-performance.md
  - references/security-and-networking.md
  - references/reference-library.md
  - examples/README.md
  - examples/hub-station.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---

# 3D Interactive UI — Roblox Skill

## Purpose

Create interfaces that feel physically integrated into the Roblox experience. The deliverable is an editable Roblox instance hierarchy with deliberate spatial composition, input behavior, state transitions, responsive handling and documented client/server boundaries.

This skill covers spatial/diegetic UI only: physical interface stations, hubs, kiosks, terminals, cockpit displays, map tables, fixed panels and camera-facing floating UI. A model viewer inside a 2D interface is a separate responsibility: use [3D Item & Creature Viewer](../3d-item-creature-viewer/SKILL.md) for ViewportFrame, WorldModel, orbit, model framing and rig animation.

## Default design direction for hubs

For most interactive Roblox hubs and fixed 3D panels, **prefer a physical station with SurfaceGui**. Treat it as the default pattern when the player should interact with a screen mounted to a console, wall, desk, machine, cockpit or other 3D structure.

A common hub composition is:

- A 3D station with a dedicated screen-face Part and a SurfaceGui attached to that physical face.
- A player avatar visible beside the station, posed toward the interface.
- A client-side Scriptable camera framing both the screen and avatar from a deliberate fixed composition.
- A separately managed movement lock while the hub interaction is active, so the avatar cannot walk/run away but can still play idle, gesture, reaction or interaction animations.
- Server-validated requests for any game-critical action initiated by the interface.

This is a **preferred default, not a universal restriction**. Use BillboardGui when the UI must always face each viewer's camera; use ScreenGui for ordinary screen-space HUD/menus; use ViewportFrame for 3D content displayed inside a 2D UI.

The SurfaceGui does not lock the camera, stop movement or pose the avatar. Those are independent systems and must be implemented, tested and restored independently.

## Activation

Activate for requests involving:
- 3D UI, spatial UI, diegetic UI, 3D hubs, interface stations, holographic terminals or world-space panels;
- fixed physical screens, terminals, computer monitors, cockpit dashboards, map tables, kiosks or panels attached to Parts;
- camera presentation modes that frame a fixed SurfaceGui and an avatar beside it;
- temporary player movement locks, avatar posing, idle/gesture animations or character orientation paired with a hub;
- camera-facing BillboardGui labels, markers, contextual prompts or floating buttons;
- Use of SurfaceGui/BillboardGui for world-space UI; not ordinary item/creature preview.

Do not activate merely because a conventional ScreenGui contains a decorative 3D-looking illustration. For ordinary flat anime panels, use [Anime Panels](../anime-panels/SKILL.md). When a project needs both, combine them: Anime Panels governs graphic language; this skill governs spatial rendering, 3D content, camera behavior and input architecture.

## Non-negotiable principles

1. **Prefer SurfaceGui for physical hub stations.** When the panel is mounted to a console and must preserve its physical front, use a fixed-face SurfaceGui unless a clear requirement contradicts it.
2. **Keep fixed and camera-facing behavior distinct.** SurfaceGui follows a BasePart face and does not turn toward the viewer. BillboardGui remains anchored in the world but always faces the camera.
3. **Treat camera and avatar control as separate systems.** Scriptable camera behavior does not disable movement; SurfaceGui does neither. Use separate camera and character/input controllers.
4. **Keep the avatar present and expressive.** A hub movement lock should prevent free locomotion without unnecessarily suppressing animation playback, idle, gestures or reactions.
5. **Specify the interaction path.** Every visible control needs an input route, an owner (client/server), feedback and a failure state.
6. **Separate presentation from authority.** Client-side UI can preview and request actions; the server validates distance, permissions, ownership, cooldowns, costs and rewards.
7. **Treat world-space scale as physical design.** Check viewing distance, angle, occlusion, readability, interaction reach and safe approach direction in the actual 3D scene.
8. **Keep the 3D model-viewer boundary explicit.** Do not implement item/creature ViewportFrame viewers here; hand that work to 3D Item & Creature Viewer.
9. **Keep controls accessible.** Mouse, touch, gamepad and keyboard behavior must be intentional. Never rely only on hover.
10. **Bound animation and rendering work.** Avoid per-frame loops for static panels, uncontrolled cloned models, excessive transparent layers and unbounded connections.
11. **Make lifecycle cleanup explicit.** Disconnect events, stop tracks, restore camera/input/character state, destroy temporary models and release references when panels close or targets disappear.
12. **Preserve existing project architecture.** Inspect current modules, remotes, state/data flow, conventions and local rules before implementation.
13. **Verify in Roblox Studio and a client session.** A browser preview or generated Luau is not proof of engine behavior.

## Required workflow

1. Classify purpose, primary action, rendering location, devices, input modes, player distance, multiplayer visibility, authority and UI states.
2. For a physical hub station, start with a 3D console and SurfaceGui fixed to its screen face. Use [container-selection.md](references/container-selection.md) to justify exceptions.
3. Define the camera composition independently: player-controlled or Scriptable, camera CFrame/Focus, framing of both station and avatar, transition and restoration.
4. Define the avatar behavior independently: movement lock, desired facing, idle/gesture/reaction animations, state restoration and respawn handling. Do not anchor the character as a generic shortcut.
5. Define panel plane, physical frame, scale in studs, orientation, viewing cone, interaction distance, lighting response, occlusion and content hierarchy. See [spatial-composition.md](references/spatial-composition.md).
6. Build the instance hierarchy and input route. For interactive SurfaceGui/BillboardGui, follow PlayerGui/Adornee requirements and BasePart query/input settings. See [interaction-and-input.md](references/interaction-and-input.md).
7. If the physical interface needs a small 3D model inspection surface, define the handoff contract and delegate its ViewportFrame scene, camera, rig and animation lifecycle to 3D Item & Creature Viewer.
8. Use motion to communicate state, not as continuous decoration. Prefer TweenService for finite transitions and one managed update loop only when continuous motion is essential.
9. Keep game-critical actions server-authoritative. Validate target, distance, permissions, ownership, cooldown, cost and request bounds.
10. Run the checklist and evaluation cases. Test desktop and mobile; include gamepad and multiplayer when supported.

## Roforge-specific implementation notes

- Use the existing versioned UI document and registry; do not introduce a parallel document schema.
- The current Roforge registry, schema and browser preview are partial. Check exact class/property support before representing a feature as editor-supported.
- ViewportFrame model rendering and rig inspection belong to 3D Item & Creature Viewer; do not claim the Roforge browser preview emulates it.
- Do not claim the editor preview reproduces Roblox world-space depth, occlusion, lighting, physics, camera behavior, input hit-testing or engine rendering.
- Exported Luau must be reviewed and tested in Roblox Studio. Never execute untrusted uploaded scripts as part of design or validation.

## Progressive disclosure

- [Container selection](references/container-selection.md)
- [Spatial composition](references/spatial-composition.md)
- [Interaction and lifecycle](references/interaction-and-input.md)
- [Camera and character control](references/camera-and-character-control.md)
- [ViewportFrame boundary and handoff](references/viewportframe-workflows.md)
- [3D Item & Creature Viewer](../3d-item-creature-viewer/SKILL.md)
- [Animation and performance](references/animation-performance.md)
- [Security and networking](references/security-and-networking.md)
- [Inspirations and official docs](references/reference-library.md)
- [Hub station example](examples/hub-station.md)
- [Other examples](examples/README.md)
- [QA checklist](checklist.md)
- [Sources and credits](SOURCES.md)
- [Evaluation suite](evals/README.md)

## Acceptance criteria

- [ ] Physical hub panels default to SurfaceGui unless a documented requirement calls for another container.
- [ ] SurfaceGui fixed-face behavior and BillboardGui camera-facing behavior are correctly selected.
- [ ] Camera framing and character movement/orientation are independent systems.
- [ ] Hub camera frames both the interface and avatar as specified.
- [ ] Movement lock prevents locomotion while preserving required animation playback.
- [ ] Camera, controls, avatar orientation and animation states are restored on exit/respawn/cancellation.
- [ ] Hierarchy and script placement are documented.
- [ ] Every control has a tested input route and visible state feedback.
- [ ] Server-authoritative actions are validated on the server.
- [ ] Scale, readability, camera angle, occlusion and interaction range are tested in 3D.
- [ ] 3D previews have correct camera framing and cleanup.
- [ ] Performance and device behavior are checked.
- [ ] Limitations and unverified behavior are reported honestly.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill.
