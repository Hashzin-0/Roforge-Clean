# Spatial composition and visual language

## Establish the physical contract
Define panel dimensions in studs and aspect ratio; mounting surface, pivot and front-face direction; player approach vector and viewing distance; viewing cone; camera movement and occlusion; fixed vs Attachment-following vs camera-tracking behavior; and whether state is shared or player-specific.

Greybox with a simple Part first. Confirm angle, reach and readable scale before textures, bevels, glows or particles.

## Visual hierarchy
1. Primary action or critical status.
2. Main title / current context.
3. Current value or selected item.
4. Secondary options.
5. Decorative telemetry, grid, particles and glow.

Never let glow, scanlines or particles obscure text.

## Visual families
- **Diegetic industrial console:** physical housing, bevels, vents, emissive indicators and SurfaceGui aligned to screen plane.
- **Anime hologram:** floating plates, angular frame, accent shards, high-contrast title; BillboardGui only when camera-facing behavior is intended.
- **Sci-fi cockpit:** fixed SurfaceGui, physical knobs, ScreenGui overlay for deep settings.
- **Fantasy rune interface:** world-mounted altar, rune plate or floating glyph ring; text/buttons remain clear.
- **Floating companion info:** Attachment + BillboardGui for name, level, health or contextual action.

## Camera and readability
Test minimum/maximum distances and oblique angles. Consider MaxDistance, AlwaysOnTop, LightInfluence, Brightness and offsets intentionally. Avoid AlwaysOnTop when world occlusion is part of the design. Keep UI away from aim/reticle and inside likely field of view.

## Composition checklist
One focal point, consistent spacing, safe margins, adequate touch targets, no decorative overlap with hitboxes, stable text baselines, and explicit empty/loading/error states.
