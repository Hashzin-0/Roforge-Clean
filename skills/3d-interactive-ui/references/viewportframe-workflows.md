# ViewportFrame responsibility boundary

ViewportFrame is a 3D rendering surface inside 2D UI. Its detailed implementation is intentionally owned by the dedicated [3D Item & Creature Viewer](../../3d-item-creature-viewer/SKILL.md).

Use that specialist for:
- ViewportFrame + Camera + CurrentCamera setup;
- WorldModel lifecycle for animated rigs;
- model bounds, fit-to-camera, orbit and zoom;
- Humanoid/AnimationController/Animator rig playback;
- material differences, lazy loading and preview performance.

This skill (3D Interactive UI) owns the physical world-space interface: SurfaceGui/BillboardGui, Adornee, input/hit testing, world-space composition, Scriptable camera framing of the station/avatar, and movement/character control. It may define a handoff contract to a separate viewer, but it must not own the viewer's model/camera/animation implementation.
