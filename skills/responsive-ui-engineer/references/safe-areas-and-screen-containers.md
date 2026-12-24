# ScreenGui containers and safe areas

## ScreenInsets
ScreenGui.ScreenInsets determines the usable area for descendants:
- CoreUISafeInsets: avoids both device cutouts and Roblox core UI/top-bar controls; recommended for interactive/important UI.
- DeviceSafeInsets: avoids physical device cutouts, but does not reserve space for Roblox core UI.
- TopbarSafeInsets: keeps content in the region between top-bar controls and the right edge of device safe area; available area is dynamic.
- None: no inset; can be obscured by cutouts/CoreGui and is appropriate only for intentional full-bleed noninteractive content.

The default CoreUISafeInsets is a sound baseline for interactive controls. Do not set every ScreenGui to None to reclaim space.

## Separate decorative and interactive layers
A useful pattern:
- Background ScreenGui: full-bleed image/gradient/world decoration; may intentionally use ScreenInsets.None.
- Interactive ScreenGui: buttons, text, prompts and gameplay information; use CoreUISafeInsets or another deliberate safe mode.

If using multiple ScreenGuis, define DisplayOrder, ownership, input and lifecycle. Avoid duplicated controls or accidental input interception.

## ClipToDeviceSafeArea and compatibility
ClipToDeviceSafeArea affects whether descendants are clipped to the device safe area. SafeAreaCompatibility can apply automatic compatibility transformations to full-screen descendants. For new work, prefer explicit ScreenInsets rather than relying on fullscreen extension behavior.

## GuiService.TopbarInset
TopbarInset represents unoccupied space within top-bar area and can change as core UI controls appear/disappear. If custom UI must align around top-bar controls, observe property changes rather than caching a one-time measurement.

## Common failures
- Buttons underneath notches/camera cutouts.
- Top-left HUD colliding with Roblox menu/chat controls.
- Full-screen background incorrectly constrained inside safe area.
- Interactive elements intentionally set to None and clipped/covered.
- Assuming all ScreenGuis share the same inset coordinate system.

## Coordinate system
Positions and sizes are relative to ScreenGui inset-adjusted bounds. When multiple ScreenGuis use different ScreenInsets, do not copy raw offsets between them without accounting for coordinate-space differences.
