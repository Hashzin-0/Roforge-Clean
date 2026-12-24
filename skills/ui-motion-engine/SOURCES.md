# Sources and research notes

Research snapshot: 2026-12-08. Prefer official Roblox documentation for engine behavior. Community resources and plugins are discovery leads, not guarantees of quality, compatibility or license.

## Official Roblox documentation

1. UI animation/tweens — TweenService, TweenInfo, properties, sequences and easing: https://create.roblox.com/docs/ui/animation
2. TweenService API: https://create.roblox.com/docs/reference/engine/classes/TweenService
3. TweenBase API — Cancel, Pause, Play, Completed and PlaybackState: https://create.roblox.com/docs/reference/engine/classes/TweenBase
4. UIPageLayout API — native page animation and easing support: https://create.roblox.com/docs/reference/engine/classes/UIPageLayout
5. CanvasGroup API — GroupTransparency/GroupColor3, flattening, clipping and texture-memory constraints: https://create.roblox.com/docs/reference/engine/classes/CanvasGroup
6. Accessibility guidelines — GuiService.ReducedMotionEnabled and reduced-motion patterns: https://create.roblox.com/docs/production/publishing/accessibility

## Community research and authoring tools

- SpringService UI spring solution discussion (DevForum, May 2026): https://devforum.roblox.com/t/springservice-a-roblox-ui-spring-animation-solution/4634284. Candidate only; source/license must be audited before adoption.
- UI Motion Studio, Creator Store asset ID 120107849653080, by @Otron_TV: https://create.roblox.com/store/asset/120107849653080/UI-Motion-Studio. Listing describes start/goal capture, preview and TweenService code generation. No open-source license was established; do not redistribute or depend on it.
- Tween Studio DevForum resource thread (September 2026): https://devforum.roblox.com/t/plugin-tween-studio-%E2%80%94-official-documentation-support/4889608. Availability and terms require independent verification.

## Assets

- Kenney Interface Sounds: https://kenney.nl/assets/interface-sounds — official page lists 100 files and Creative Commons CC0. Suitable as optional UI audio feedback. Check the included license file at the time of download.
- Kenney UI Audio: https://kenney.nl/assets/ui-audio — candidate free UI audio pack; verify its current license file before shipping.

## Inspiration and design references

- Material Design motion guidance: https://m3.material.io/styles/motion/overview
- Roblox Creator Hub UI documentation: https://create.roblox.com/docs/ui
- Motion design principles (timing, anticipation, follow-through and staging) are used as general design heuristics; no proprietary animation or visual assets are copied.

## Provenance policy

No third-party code, plugin binaries, audio files or visual assets are bundled in this Skill. Asset references are not a license grant for Roblox uploads. Re-check the source page and license file when a consuming project downloads or redistributes any asset.
