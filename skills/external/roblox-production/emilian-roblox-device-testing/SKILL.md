---
name: roblox-device-testing
description: Test and diagnose Roblox UI across Studio Device Simulator presets, custom resolutions, phones, tablets, consoles, VR, portrait, landscape, and Play-mode runtime UI. Use for responsive UI, safe areas, clipping, overlap, text truncation, touch targets, focus/navigation, input switching, color-independent cues, reduced motion, text scaling, localization expansion, or device-specific accessibility visual QA; do not use for unrelated gameplay testing.
---

# Roblox Device Testing

## Canonical guidance

Before changing Studio state, invoke the Roblox Studio MCP `skill` tool with `skill_name: "rbx-device-simulator-lua"` and follow the returned Roblox-authored instructions.

If retrieval fails, read [references/device-checklist.md](references/device-checklist.md) before continuing.

For accessibility or localization-sensitive UI, also read [references/accessibility-localization.md](references/accessibility-localization.md). Verify current Roblox support with `$roblox-docs` rather than assuming generic engine capabilities.

## Select the correct Studio

1. Call `list_roblox_studios` before any mutation.
2. If exactly one instance is connected, make it active when needed.
3. If several are connected, select the one clearly matching the user's named place. Ask only when the correct target is ambiguous.
4. Call `get_studio_state` and note the available DataModels.

Never rely on the proxy's heuristic when changing a game.

## Workflow

1. Inspect `StarterGui`, `ScreenOrientation`, enabled `ScreenGui` objects, safe-area settings, and Scale-versus-Offset sizing with `execute_luau` in the Edit DataModel.
2. Read `StudioDeviceSimulatorService:GetDeviceListAsync()` and device info fresh. Match display names dynamically; do not hardcode internal device IDs.
3. Use landscape unless the user requests portrait or the game's orientation settings require it. For broad comparisons, choose representative phone, tablet, console, VR, and lowest-resolution presets when available.
4. Set the device and orientation in Edit mode, wrap simulator calls in `pcall`, and wait at least `task.wait(0.2)` after setters before measuring or capturing.
5. Use `screen_capture` as primary visual evidence. Query actual viewport and GUI bounds with Luau instead of guessing pixel positions from the screenshot.
6. If UI is created only at runtime, set the device before starting Play, then use `start_stop_play`, capture the live UI, and inspect `get_console_output`.
7. When interaction is requested, use mouse or keyboard input deliberately and capture the resulting state. Add a short wait between pointer movement and clicking.
8. Report per-device resolution, viewport, console status, observed issue, evidence, severity, and a concrete fix direction.

When accessibility or localization is in scope, test focus order/navigation, input switching, text scaling/expansion, non-color cues, reduced-motion behavior, subtitles or visual sound cues where applicable, and whether generated/baked text blocks localization.

## Cleanup is mandatory

Use a finally-style cleanup even after errors:

- Stop Play if this workflow started it.
- Restore landscape if the workflow changed orientation.
- Call `StopSimulationAsync()` to restore the default viewport.
- Restore any persistent simulator scaling mode that the workflow changed.
- Tell the user that Studio was reset.

Do not leave Studio in a simulated device, portrait orientation, or Play state.

## Finding rules

- Treat reflow or proportional shrinking as expected when layout rules intentionally cause it.
- Flag clipping, unintended overlap, unreachable controls, unsafe edge placement, unreadable text, and missing required elements.
- Treat device-specific disappearance as ambiguous until code or product intent confirms whether it is intentional.
- Recommend responsive fixes; do not edit UI unless the user asked for a fix.
- Do not claim WCAG, screen-reader, RTL, controller, or accessibility compliance from visual inspection alone. State exactly what was exercised and what remains unsupported or unverified.

## References

- [Accessibility and localization](references/accessibility-localization.md): inclusive UI/device test matrix.
