# Libraries, assets and design inspiration

## Native Roblox-first recommendation
Start with built-in StyleQuery, StyleSheet/StyleLink, UDim2, UIListLayout/UIGridLayout, UIFlexItem, AutomaticSize, ScrollingFrame, UISizeConstraint, UIAspectRatioConstraint and UIScale. This reduces dependency risk and gives designers Studio-native controls.

## Third-party projects reviewed
- BetterScale — https://github.com/not-another-luau-lib/BetterScale. Responsive UIScale helper using reference resolution and clamped scale range. Repository moved during review; license/current maintenance not verified. Research lead only.
- StarGaze — https://github.com/Starlight-Solutions-Inc/StarGaze. Search result describes scale-based responsive helper and templates. Direct repository metadata was not verified. Inspiration only.
- Luix — https://github.com/D-M-dev/Luix. React-inspired framework with a Scaler module and responsive support. License not confirmed in this review; no code reuse.
- Interfacer — https://github.com/Rezwo/Interfacer. Typed reactive framework mentions responsive preferences, layout and virtual collections. Review exact LICENSE/NOTICE and package compatibility before adoption.
- RobloxForge — https://github.com/CosmicCheesee/RobloxForge. MCP project advertises UI render/audit and device-preview workflows. Tool claims and current compatibility were not independently tested; workflow inspiration only.
- Rex — https://devforum.roblox.com/t/rex-modern-reactive-ui-framework-for-roblox/3778193. Declarative/reactive framework example; not a requirement.

No third-party package is required. Do not add dependencies unless a real project needs one.

## Visual inspiration and community discussion
- Roblox Staff, Designing UI — https://devforum.roblox.com/t/designing-ui-tips-and-best-practices/3074034. Demonstrates proportional sizing and constraints across aspect ratios.
- StyleQuery release thread — https://devforum.roblox.com/t/full-release-stylequery-more-styling-features/4566519. Native adaptive styling workflow and community context.
- Ceniza Port — https://cenizaport.org/. HUD, shop, inventory and menu examples for visual critique, not source assets.

## Asset sourcing
Responsiveness is primarily a layout/interaction discipline; it usually needs no external asset pack. For optional icons/backgrounds:
- Roblox Creator Store: https://create.roblox.com/store — inspect each item's creator terms and permissions.
- Kenney: https://kenney.nl/assets — many UI packs are CC0; verify the specific pack's license/version.
- OpenGameArt: https://opengameart.org/ — licenses vary by asset; check attribution and redistribution.
- Figma Community files may inspire layout studies; do not redistribute third-party kits without permission.

Do not include assets just to make a Skill look complete. Record exact URL, author, license, date checked and allowed use before bundling.
