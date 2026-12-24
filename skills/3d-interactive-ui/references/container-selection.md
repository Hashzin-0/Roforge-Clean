# Rendering container selection

Choose the container by the spatial contract: where the UI is anchored, which way its plane faces, and whether the interface should rotate with the viewer.

| Technology | Spatial anchor | Orientation relative to camera | Intended use |
|---|---|---|---|
| ScreenGui | Player's screen | Fixed to screen | HUD, menus, modal details |
| SurfaceGui | A selected face of a BasePart / Adornee | **Fixed to that face**; does not turn to follow the camera | Default for physical hub stations, terminals, cockpit consoles, kiosks, control panels and world maps |
| BillboardGui | Position of a BasePart / Attachment / Adornee | **Always faces the camera** as the viewer changes angle | Nameplates, health bars, floating markers, labels and camera-facing floating menus |
| ViewportFrame | Inside a 2D GuiObject | Uses its own Camera | Rotating item/character/pet preview |
| Physical 3D geometry | Workspace | Depends on scene transform | Buttons, levers, knobs and tactile controls |

## Preferred default: SurfaceGui for physical hubs

When a hub is designed around a physical 3D station, begin with a console model and a dedicated screen-face Part. Attach the interface to that face with SurfaceGui. Keep the screen plane fixed to the console; the player and camera are framed around the station.

This is the recommended default for most fixed 3D panels and hubs in this skill. It is not a claim that SurfaceGui is always the correct choice: if the UI must rotate toward every viewer, select BillboardGui instead.

## The essential distinction: SurfaceGui vs BillboardGui

### SurfaceGui — fixed surface

A SurfaceGui projects GuiObjects onto one face of a BasePart, selected by `Face`. Its plane follows the part's transform. If the player walks around the object or looks from an oblique angle, the UI does **not** rotate to face the player. It can become angled, narrow in perspective, partially occluded or invisible from the back, depending on the part and occlusion settings.

Use it when the screen is physically part of the world: a terminal, computer monitor, cockpit display, kiosk, map table or machine panel. It is the preferred hub choice when the design should preserve a stable physical front.

### BillboardGui — camera-facing surface

A BillboardGui is anchored at a world position or Adornee, but its UI always faces the viewing camera. As the player changes position or viewing angle, the UI turns to remain front-facing. This is the intended behavior for floating nameplates, health bars, objective markers, NPC labels and menus that must remain readable from different directions.

It is not a fixed physical screen. Use it only when camera-facing behavior is intentional.

## Camera lock and character control are separate systems

Neither SurfaceGui nor BillboardGui locks the player's camera or freezes/turns the character. These are independent gameplay controls:

- Use the local `Workspace.CurrentCamera` and `CameraType = Enum.CameraType.Scriptable` when the experience needs a scripted, fixed or cinematic camera. Set `CFrame` deliberately and maintain `Focus` as required.
- Manage character movement separately through the game's existing input/controller architecture.
- `Humanoid.AutoRotate = false` disables automatic turning toward the movement direction; **it does not freeze movement**. If the character must be immobilized, handle movement input or character control separately and restore the previous state on exit.
- If needed, rotate the character independently using a deliberate, bounded character-orientation system. Do not assume the SurfaceGui performs this.

A common kiosk/hub pattern is therefore: fixed SurfaceGui on the station + client camera controller framing the screen and avatar + optional movement lock and avatar-pose controller. The SurfaceGui provides the physical screen; scripts provide the presentation mode.

## Decision tree

1. Is the UI physically attached to a panel face and should stay aligned with it? Use SurfaceGui.
2. Is this a physical hub/terminal and the user expects a fixed screen beside their avatar? Prefer SurfaceGui and compose the camera around it.
3. Must the UI remain facing the player's camera while anchored to a world point? Use BillboardGui.
4. Must the camera move to a predetermined composition or become temporarily locked? Add a separate camera controller; do not choose a GUI container to solve this.
5. Must the character stop moving or face the console? Add separate character/input control, with explicit restoration.
6. Is the UI a menu on the player's screen? Use ScreenGui.
7. Is the player inspecting a 3D object inside inventory/shop? Use ViewportFrame.
8. Does interaction require physical depth, collision or tactile controls? Use Parts/Attachments with raycast, ProximityPrompt or an appropriate interaction component.

## Hybrid patterns

- **Physical kiosk:** terminal model + SurfaceGui fixed to screen face + ProximityPrompt + optional ScreenGui detail modal.
- **Hub station with avatar:** physical station + SurfaceGui + Scriptable camera framing screen and avatar + separate movement lock + idle/gesture animation.
- **Kiosk presentation mode:** physical terminal + SurfaceGui + scripted camera framing + optional separately controlled avatar movement/rotation.
- **Floating contextual menu:** Attachment + BillboardGui + distance/visibility rules.
- **Floating objective marker:** Attachment + BillboardGui; camera-facing label remains legible as player circles the target.
- **3D inventory viewer:** ScreenGui card + ViewportFrame + isolated WorldModel + dedicated Camera.
- **Anime hologram:** anchored geometry + choose SurfaceGui for a fixed projection plane or BillboardGui for a camera-facing holographic plate. Do not label the two behaviors interchangeable.

## Input and rendering notes

- Interactive SurfaceGui and BillboardGui buttons generally need the GuiObject container under PlayerGui (often cloned from StarterGui) with Adornee targeting the world object.
- For interactive SurfaceGui, the target BasePart's CanQuery must be true.
- For clickable BillboardGui descendants, set Active on the BillboardGui and the button as required by the API.
- AlwaysOnTop controls occlusion; it does not change whether a BillboardGui faces the camera or whether a SurfaceGui follows its part face.
- BillboardGui scale components represent studs, not the same screen-scale semantics as ScreenGui.
- SurfaceGui Face determines which side of the part receives the UI.

## Do not confuse

- BillboardGui camera-facing orientation is automatic; it is not a manually rotated SurfaceGui.
- SurfaceGui fixed orientation is relative to the selected part face, not a camera lock.
- CameraType Scriptable controls camera behavior; it does not select or orient the GUI container.
- Humanoid.AutoRotate affects automatic character rotation, not movement lock.
- ViewportFrame does not place its model in Workspace.
- SurfaceGui is not automatically interactive merely because it is parented to a Workspace Part.

## Official references

- [In-experience UI containers](https://create.roblox.com/docs/ui/in-experience-containers)
- [SurfaceGui API](https://create.roblox.com/docs/reference/engine/classes/SurfaceGui)
- [BillboardGui API](https://create.roblox.com/docs/reference/engine/classes/BillboardGui)
- [Customize the camera](https://create.roblox.com/docs/workspace/camera)
- [CameraType enum](https://create.roblox.com/docs/reference/engine/enums/CameraType)
- [Humanoid API — AutoRotate](https://create.roblox.com/docs/reference/engine/classes/Humanoid)
- [ViewportFrame API](https://create.roblox.com/docs/reference/engine/classes/ViewportFrame)
