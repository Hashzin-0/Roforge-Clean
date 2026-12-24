# Sources, research and provenance

Research date: 2026-12-08. Roblox Creator Hub is authoritative for engine behavior. DevForum posts and GitHub repositories are community references; inspect current source, dependencies and licenses before adopting them. Links are discovery references, not endorsements.

## Official Roblox documentation

- User interface overview: https://create.roblox.com/docs/ui
- UI objects and layout overview: https://create.roblox.com/docs/building-and-visuals/ui
- GuiObject API: https://create.roblox.com/docs/reference/engine/classes/GuiObject
- ScreenGui API and safe-area properties: https://create.roblox.com/docs/reference/engine/classes/ScreenGui
- Size modifiers and constraints: https://create.roblox.com/docs/ui/size-modifiers
- UI appearance modifiers: https://create.roblox.com/docs/ui/appearance-modifiers
- ImageLabel API, ScaleType, Tile and Slice: https://create.roblox.com/docs/reference/engine/classes/ImageLabel
- ImageButton API: https://create.roblox.com/docs/reference/engine/classes/ImageButton
- UI 9-slice design: https://create.roblox.com/docs/ui/9-slice
- TextLabel API, FontFace, RichText and sizing: https://create.roblox.com/docs/reference/engine/classes/TextLabel
- Creator Store: https://create.roblox.com/docs/production/creator-store
- Assets and font assets: https://create.roblox.com/docs/projects/assets
- Implement designs in Studio: https://create.roblox.com/docs/tutorials/curriculums/user-interface-design/implement-designs-in-studio

## Community references — reconstruction and visual craft

- Roblox DevForum, UI Design Starter Guide: https://devforum.roblox.com/t/ui-design-starter-guide/53461
  - Useful explanation of 9-slice regions and why corners stay intact while centers/edges stretch. Older tutorial; use current Creator Hub API for exact behavior.
- Roblox DevForum, How to make a GUI (Part 1): https://devforum.roblox.com/t/how-to-make-a-gui-part-1-getting-started/3841093
  - Introductory overview of Frame, labels, buttons, ImageLabel, UICorner, UIStroke and UIGradient.
- Roblox DevForum, Guidance and Tutorials on UI/GUI Elements: https://devforum.roblox.com/t/guidance-and-tutorials-on-uigui-elements/669244
  - Community examples for layered text, shadows and UIGradient. Treat screenshots as inspiration, not canonical property values.
- Roblox DevForum, How To Make Simple & Modern UI: https://devforum.roblox.com/t/how-to-make-simple-modern-ui/1937876
  - Example-driven styling workflow; verify properties in current Studio rather than copying settings blindly.

## Converter and analysis tool references

- [figrbx](https://github.com/thynomex/figrbx) — TypeScript Figma plugin + Roblox Studio plugin. Repository metadata and LICENSE inspected 2026-12-08; MIT license confirmed. README describes a local bridge, native instance generation, image upload to the user's Roblox account, editable text and explicit approximation reports. It is a converter, not a screenshot-analysis engine. Early project with low adoption at time of review; audit bridge, OAuth/token handling, generated Luau and current issues before installation. No code copied.
- [xtrair/figma-to-roblox-ui](https://github.com/xtrair/figma-to-roblox-ui) — Claude Skill for Figma-to-Studio reconstruction. Repository MIT license confirmed 2026-12-08. Useful coordinate formulas, native-vs-image reasoning and visual QA ideas. Its prescriptive Scale-only / centered-anchor / TextScaled defaults are not universal Roblox rules; choose sizing based on parent geometry, fixed details, input and target devices. No content copied.
- [Rawblocky/RobloxPlugin-FigmaToRoblox](https://github.com/Rawblocky/RobloxPlugin-FigmaToRoblox) — MIT license metadata and archived status confirmed 2026-12-08. Historical converter; README warns its offset-based output is not a perfect replica. Reference only; do not recommend as a maintained default.
- [Blockprint Figma-to-Roblox importer discussion](https://devforum.roblox.com/t/plugin-blockprint-figma-to-roblox-ui-importer-now-completely-free/5003455) — November 2026 community announcement describes editable native UI and approximation reporting. No independent license verification was established; treat as unverified third-party software.
- [RoImport](https://roimport.com/) — product site describes Figma-to-Studio import of components, images, gradients and layouts. Legal terms and data handling were not verified; evaluate privacy, pricing and terms before use.
- [UI-X](https://github.com/ShakAsante/ui-x) — MIT-licensed Roblox Studio plugin repository describing conversion of existing UI into reusable components. Inspect current maintenance, dependencies, supported frameworks and plugin source before installing.
- [Roblox UI Design Starter Guide](https://devforum.roblox.com/t/ui-design-starter-guide/53461) — foundational community reference for 9-slice and visual asset handling.

## Asset and rights notes

Creator Store offers images, fonts, UI elements and plugins, but free acquisition is not equivalent to open-source redistribution. Read the creator's license and Roblox asset permissions; restricted assets require explicit permission. Creator Store asset policies also prohibit obfuscated or remote-loaded code patterns. See the official Creator Store documentation above.

No external UI image, icon, font, plugin binary, model or code has been bundled in this Skill. Use original assets or assets with an explicit license for the intended use. A screenshot is not a license to reuse protected art, logos, characters or fonts.

## Research limitations

- No source project or original hierarchy was available for a generic screenshot, so hierarchy and property values remain inferred unless directly observed.
- Third-party converter claims are not equivalent to an independent compatibility audit.
- No plugin was installed, no external script was executed and no asset was copied into the repository.
