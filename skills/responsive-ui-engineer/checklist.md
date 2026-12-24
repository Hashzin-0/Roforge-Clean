# Responsive UI Engineer — implementation checklist

## Discovery
- [ ] Read project instructions and inspect real UI hierarchy.
- [ ] Record supported platforms, orientations, viewport classes and input modes.
- [ ] Inspect ScreenGui.ScreenInsets, IgnoreGuiInset and safe-area strategy.
- [ ] Identify layout, constraints, AutomaticSize and explicit geometry owners.
- [ ] Capture current UI at representative viewport sizes.

## Responsive specification
- [ ] Identify minimum content width/height for each composition.
- [ ] Define compact, regular and expanded behavior by content, not device labels alone.
- [ ] Define portrait and landscape composition if both are supported.
- [ ] Decide which content reflows, wraps, scrolls, collapses or moves into navigation.
- [ ] Preserve primary actions and essential information.
- [ ] Define text wrapping and long-content behavior.

## Implementation
- [ ] Prefer parent-relative UDim2 and layout containers.
- [ ] Add constraints only where they preserve real invariants.
- [ ] Use StyleQuery for conditional styling when appropriate.
- [ ] Use runtime controller only for structural/behavioral adaptation.
- [ ] Keep one clear owner for geometry.
- [ ] Use PreferredInput for input presentation and prompts.
- [ ] Respect PreferredTextSize.
- [ ] Separate decorative full-bleed backgrounds from safe interactive content.
- [ ] Avoid unbounded viewport polling and unnecessary dependencies.

## Verification
- [ ] Device Emulator: phone portrait and landscape.
- [ ] Device Emulator: tablet portrait and landscape.
- [ ] Device Emulator: laptop/desktop and wide aspect ratio.
- [ ] Device Emulator: console/TV where supported.
- [ ] Controller Emulator/gamepad focus and navigation.
- [ ] Touch activation and target reachability.
- [ ] PreferredTextSize Medium through Largest.
- [ ] Notch/top-bar safe-area behavior.
- [ ] Long strings, empty/loading/error states and scrolling.
- [ ] Record exact tested devices/resolutions and known gaps.
