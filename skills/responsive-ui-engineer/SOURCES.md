# Sources, libraries, assets and credits

Research reviewed on 2026-12-08. This package references sources; it does not bundle third-party code, models, images, sounds, plugins or assets.

## Official Roblox documentation — primary authority
- https://create.roblox.com/docs/production/publishing/adaptive-design — adaptive design: input fluidity, responsive layout, dynamic sizing and legibility.
- https://create.roblox.com/docs/projects/cross-platform — cross-platform UI, ViewportDisplaySize and adaptive layout.
- https://create.roblox.com/docs/ui/styling — UI Styling, StyleSheet, StyleLink and conditional style system.
- https://create.roblox.com/docs/ui/styling/editor — Style Editor and built-in/custom StyleQueries.
- https://create.roblox.com/docs/reference/engine/classes/StyleQuery — conditions, IsActive and query API.
- https://create.roblox.com/docs/ui/styling/css-comparisons — built-in selectors and comparisons with CSS media/container queries.
- https://create.roblox.com/docs/ui/position-and-size — UDim2, AnchorPoint and layout structures.
- https://create.roblox.com/docs/ui/size-modifiers — UIScale, UISizeConstraint, UIAspectRatioConstraint, UITextSizeConstraint.
- https://create.roblox.com/docs/reference/engine/classes/GuiObject — AutomaticSize.
- https://create.roblox.com/docs/reference/engine/classes/UIListLayout — wrapping, flex and AutomaticSize interactions.
- https://create.roblox.com/docs/reference/engine/classes/UIGridLayout — grid cells and layout constraints.
- https://create.roblox.com/docs/reference/engine/classes/ScreenGui — ScreenInsets, safe area and clipping.
- https://create.roblox.com/docs/reference/engine/enums/ScreenInsets — CoreUISafeInsets, DeviceSafeInsets, TopbarSafeInsets and None.
- https://create.roblox.com/docs/reference/engine/classes/GuiService — ViewportDisplaySize, PreferredTextSize and TopbarInset.
- https://create.roblox.com/docs/input — PreferredInput and cross-platform input.
- https://create.roblox.com/docs/production/publishing/accessibility — preferred text size, AutomaticSize, TextWrapped and reduced motion.
- https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/implement-designs-in-studio — Device Emulator and actual resolution workflow.
- https://github.com/Roblox/creator-docs — source repository for public Creator documentation.

## Community research and design references
- https://devforum.roblox.com/t/designing-ui-tips-and-best-practices/3074034 — Roblox staff/community explanation of scale, offsets and constraints.
- https://devforum.roblox.com/t/full-release-stylequery-more-styling-features/4566519 — StyleQuery release announcement, use cases and rollout history.
- https://devforum.roblox.com/t/rex-modern-reactive-ui-framework-for-roblox/3778193 — declarative UI framework example; architecture reference only.
- https://cenizaport.org/ — Roblox interface portfolio for HUD, shop, inventory and menu composition; visual inspiration only.

## Open-source projects reviewed
| Project | What was reviewed | License status at review | Use |
|---|---|---|---|
| BetterScale — https://github.com/not-another-luau-lib/BetterScale | Responsive UIScale helper using reference resolution and clamped scale | Repository moved/redirected during review; exact license/current maintenance not confirmed | Research lead only; do not bundle |
| StarGaze — https://github.com/Starlight-Solutions-Inc/StarGaze | README search result describes scale-based responsive helper and templates | Search result describes MIT, but repository metadata was not verified directly | Inspiration only; verify before adoption |
| Luix — https://github.com/D-M-dev/Luix | React-inspired framework with a Scaler module and responsive support | License not confirmed in this review | Concept reference only; no code reuse |
| Interfacer — https://github.com/Rezwo/Interfacer | Typed reactive framework mentions responsive preferences, layout and virtual collections | License/NOTICE files exist; review exact terms/dependencies before adoption | Architecture research only |
| RobloxForge — https://github.com/CosmicCheesee/RobloxForge | MCP project advertises UI render/audit and device-preview workflows | Tool claims and compatibility not independently tested | Workflow inspiration; not a dependency |
| Rex — https://devforum.roblox.com/t/rex-modern-reactive-ui-framework-for-roblox/3778193 | Declarative/reactive framework example | No code/license audit performed | Conceptual reference |

## Asset and design-resource policy
Responsive behavior is primarily structural and uses Roblox-native instances; imported visual assets are not required.
- Roblox Creator Store: https://create.roblox.com/store — inspect each item's creator terms and permissions.
- Kenney: https://kenney.nl/assets — many UI packs are CC0; verify the specific pack's license/version.
- OpenGameArt: https://opengameart.org/ — licenses vary by asset; check attribution and redistribution.
- Figma Community files may inspire layout studies; do not redistribute third-party kits without permission.
- Record exact URL, author, license, date checked and allowed use before bundling anything.

## Research conclusions
1. Prefer native Roblox StyleQuery for conditional styling where it covers the requirement.
2. Use layout/constraint primitives for geometry and content flow.
3. Use custom Luau only for structural changes or behavior the native style system cannot express.
4. Use Studio emulators to verify real Roblox client conditions.
5. No third-party implementation or asset is bundled by this Skill.
