# Roblox implementation notes

## 1. Containers and instance roles

For screen-space UI, ScreenGui is the normal container and is copied from StarterGui to each player's PlayerGui. Use Frames as layout containers, TextLabels for dynamic text, ImageLabels for artwork, and TextButtons/ImageButtons for input. A SurfaceGui or BillboardGui is a world-space choice and belongs to the 3D Interactive UI skill.

Keep decorative art separate from hitboxes. A transparent image should not become the only interactive target unless its interaction bounds are intentionally rectangular and tested.

## 2. Layout and sizing

Use Position, Size, AnchorPoint and ZIndex deliberately. Layout structures such as UIListLayout and UIGridLayout position their sibling GuiObjects and can override manually authored Position. Do not mix manual positioning with layout control without understanding which system owns placement.

Use Scale for proportional relationships and Offset for controlled pixel details; choose per component rather than mixing random values. Apply UIAspectRatioConstraint to artwork that must not distort, and UISizeConstraint when minimum/maximum dimensions are required. UIScale is useful for controlled global scaling but does not replace responsive composition.

Respect ScreenGui safe-area behavior, top bar and device insets. Use Studio Device Emulator and actual target devices. A 1920×1080 mockup is a design reference, not a universal runtime coordinate system.

## 3. Image assets and slicing

Use transparent PNG for irregular artwork when appropriate. Keep dynamic text outside images. Nine-slice is for assets designed with stretchable corners/edges; it does not preserve arbitrary diagonal silhouettes automatically. Inspect SliceCenter/SliceScale on the real asset in Studio.

For a custom anime panel, use Anime Panels for geometry-specific recipes. For an overall screen, this skill determines visual hierarchy and how the panel relates to other screens.

## 4. Layering

Create named layers or containers for HUD, screen content, overlays, notifications and accessibility/focus. Set DisplayOrder for independent ScreenGuis and ZIndex for descendants. Use ClipsDescendants only when clipping is intentional. Test close buttons, dropdowns, tooltips and focus indicators against all overlapping layers.

## 5. Input and accessibility

Use Activated for cross-input button activation where suitable. Define keyboard/gamepad navigation explicitly, including SelectionGroup/SelectionImageObject or directional selection where appropriate and supported. Do not make hover the only discoverability path. Ensure focus indication is visible over both light and dark art.

Test touch hitboxes and spacing on a phone. Do not assume desktop mouse behavior transfers to touch or console.

## 6. Animation and lifecycle

For finite transitions, TweenService is the standard engine service. Keep motion intent separate from state logic. Store and cancel active tweens where necessary; do not stack duplicate transitions on repeated activation. On screen close, disconnect connections, stop temporary effects and restore focus to the invoking control.

This skill defines system-level motion intent; detailed choreography belongs to the planned UI Motion Engine.

## 7. Data and authority

Treat client-side values as display state, not authority. Validate purchases, rewards, currency, inventory ownership, progression and random outcomes on the server. Remotes must validate arguments, permissions, current state, rate and idempotency as appropriate. Do not expose private data through UI replication.

## 8. Roforge limitations

The Roforge class/property registry and renderer are partial. Check actual schema support before claiming a class or property can be edited or previewed. The web preview cannot certify Roblox fonts, safe-area behavior, input selection, rich text, UI layout, gradients, shadows, image slicing or engine rendering. Exported Luau must be reviewed and tested in Studio.
