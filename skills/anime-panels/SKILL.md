---
name: anime-panels
version: 2.0.0
description: Design and implement anime-inspired Roblox game panels with slanted title banners, angular or asymmetric silhouettes, layered ImageLabels, editable content, and responsive Roblox GuiObjects. Use when creating, rebuilding, reviewing, or adapting anime-style rewards, stats, inventory, shop, quest, summon, profile, or settings panels.
license: MIT
compatibility:
  - Roblox Studio
  - Luau
  - Roforge UI document schema 1.0 (partial preview support)
tags:
  - roblox
  - ui
  - anime
  - hud
  - geometric-panels
  - image-label
  - game-interface
entrypoint: SKILL.md
references:
  - references/visual-language.md
  - references/roblox-implementation.md
  - references/panel-recipes.md
  - references/reference-library.md
  - checklist.md
  - SOURCES.md
---

# Anime Panels — Roblox UI Skill

## Purpose

Create anime-game panels with the visual grammar seen in anime simulators, RPGs, gacha games, battlers, and action games: a distinctive slanted title banner, a non-standard geometric body, stacked plates, hard shadows, graphic textures, vivid accents, and clear interactive content.

The output must be a **real, editable Roblox UI hierarchy**, not merely a flattened screenshot. Use images for silhouettes and artwork that Roblox Frames cannot express; keep text, values, slots, buttons, and changing content as separate instances.

## Activation

Activate when the request mentions or visually implies:
- anime panels, anime HUD, angular game UI, slanted/ribbon headers, trapezoid panels, chamfered panels, comic halftone UI;
- Rewards, Stats, Inventory, Shop, Quest, Summon/Gacha, Battle Pass, Profile, Skill Tree, Settings or popup panels in this visual family;
- rebuilding a supplied screenshot or adapting a visual reference with layered geometric plates.

Do not activate for every dark/neon interface. If the user asks for a conventional rectangular interface, do not force this style. When the request combines anime panels with another skill, keep the anime visual system separate from gameplay logic, persistence, monetization, and server authority.

## Non-negotiable design principles

1. **Banner is a separate visual object.** The title header is an independent slanted plate that overlaps or docks to the body. It must have its own shape, shadow/accent and editable title.
2. **The body is not a plain Frame.** Use transparent ImageLabels or a composed set of image layers for trapezoids, skewed quadrilaterals, clipped corners, notches, fins, tabs and asymmetric silhouettes.
3. **Separate geometry from content.** Images provide the silhouette, textures and decoration; Frames and layouts provide content regions; TextLabels provide all dynamic text; buttons remain interactive instances.
4. **Build depth intentionally.** Use a restrained stack of rear shadow, accent plates, body, texture, inner lighting, banner, content and controls. Every layer must have a reason.
5. **Preserve readability.** Geometry, halftone, glow and decoration must not compete with the title, metrics or primary action.
6. **Keep a coherent visual system.** Reuse a limited palette, stroke language, angle family, spacing scale, typography roles and button states across related panels.
7. **Design responsively.** The composition must survive phone, tablet, desktop and different aspect ratios; do not scale a desktop screenshot blindly.
8. **Use assets responsibly.** Record creator, source URL, license/terms and asset ID. A reference image is not permission to reuse the artwork.

## Required workflow

### 1. Read the brief and inspect references

Identify the panel purpose, primary action, secondary actions, content states, target devices, supplied reference images and requested fidelity. Distinguish:
- **reference-only:** reproduce the visual language with original assets;
- **asset reuse:** the user explicitly supplies or licenses an asset for use;
- **faithful reconstruction:** match layout and proportions, but still rebuild dynamic content as instances.

Do not invent text, game stats, prices, reward values or interactions that are not specified. Mark assumptions.

### 2. Decompose the visual

Before building, identify:
- body silhouette and polygon family;
- banner angle, width, overlap and title alignment;
- rear shadow and colored tabs/fins;
- texture type and density;
- close-button position;
- content safe area;
- slots/cards, metric blocks, progress bars and primary CTA;
- states such as selected, locked, claimed, disabled, hover/focus and pressed.

Use `references/visual-language.md` for composition rules and visual diagnostics.

### 3. Define the image/instance boundary

Use image assets for:
- polygonal body silhouettes and angular header plates;
- irregular borders, cutouts, shards, sparkles, speed lines and halftone patterns;
- artwork or icons that cannot be expressed cleanly with native UI instances.

Use native instances for:
- all text that can change or be localized;
- counters, stats, odds, prices and progress values;
- reward/item slots and repeated lists;
- buttons, hitboxes, tabs, toggles, sliders and scroll containers;
- layout, constraints and responsive behavior.

Never flatten a panel into one image if any of its content must update, localize, respond to input or be data-driven.

### 4. Build the Roblox hierarchy

Follow `references/roblox-implementation.md`. A recommended structure is:

```text
ScreenGui
└── AnimePanel (Frame, transparent root / layout container)
    ├── ShadowPlate (ImageLabel)
    ├── AccentBackplates (Folder or grouped ImageLabels)
    ├── BodyShape (ImageLabel)
    ├── BodyTexture (ImageLabel)
    ├── InnerLighting (ImageLabel / UIGradient where appropriate)
    ├── HeaderShadow (ImageLabel)
    ├── HeaderShape (ImageLabel)
    ├── HeaderAccent (ImageLabel)
    ├── HeaderTitle (TextLabel)
    ├── Content (Frame, transparent)
    │   ├── SectionLabels (TextLabels)
    │   ├── Slots / Metrics / Rows (Frames, ImageLabels, layouts)
    │   └── Actions (TextButtons / ImageButtons)
    ├── CloseButton (ImageButton / TextButton)
    └── Decorations (ImageLabels, non-interactive)
```

This is a logical template, not a requirement to create every node. Use folders for organization where appropriate; use Frames for actual GUI layout and do not assume a Folder provides layout behavior.

### 5. Implement geometry and visual assets

- Prefer transparent PNG assets with clean alpha edges for irregular silhouettes.
- Keep body, header, shadow, accents and texture separate when independent recoloring, animation or resizing is required.
- Use a single combined asset only when the elements are static, share the same transform, and splitting them would add needless draw/asset complexity.
- Keep a dedicated safe content region inside the silhouette; don't place text on diagonal cuts or under the header.
- Do not apply `UIStroke` expecting it to trace the opaque contour of an ImageLabel; it outlines the GuiObject bounds, not the alpha silhouette.
- Use 9-slice only for artwork intentionally designed with stretchable corners/edges. It is usually unsuitable for a trapezoid whose diagonal edges must retain their angle.
- Do not use a Frame rotation as a substitute for a correctly designed body silhouette if the resulting content/hitboxes become skewed or hard to interact with.

### 6. Build content and interaction

Choose a recipe from `references/panel-recipes.md`. Use layouts and constraints for repeated content. Keep interaction hitboxes independent from transparent decorative art. Provide explicit states and feedback; don't make users rely on hover alone.

### 7. Preview, test and revise

Use the available editor preview for structural iteration, then validate in Roblox Studio and the Roblox client. Test:
- desktop and at least one narrow phone aspect ratio;
- title/body overlap, close-button clearance and safe area;
- alpha fringes, scaling artifacts, texture contrast and ZIndex;
- text legibility, localization expansion and dynamic values;
- touch/gamepad selection and hitbox size;
- scrolling, clipping and state changes;
- asset availability and permissions.

The Roforge browser preview is approximate. It is not the Roblox renderer and cannot certify pixel-perfect engine behavior. See `checklist.md`.

## Roforge-specific implementation notes

- Represent the interface as the existing versioned tree of Roblox instances; do not invent a second document format.
- The current Roforge schema/catalog/preview only covers a subset of Roblox classes and properties. Check the actual registry and schema before promising that a property or class is supported.
- Exported Luau must be reviewed and tested in Studio. Never claim the export was executed unless it was.
- Do not execute uploaded Luau, imported skills, downloaded scripts or external repository code as part of the design workflow.
- When the editor cannot render a class/property faithfully, state the limitation and preserve the real Roblox property in the document only if the schema supports it.

## References and progressive disclosure

Read only the detailed guides needed for the current task:
- Visual composition and design tokens: [visual-language.md](references/visual-language.md)
- Roblox implementation and asset geometry: [roblox-implementation.md](references/roblox-implementation.md)
- Recipes and example hierarchy patterns: [panel-recipes.md](references/panel-recipes.md)
- Curated image, video, community and documentation references: [reference-library.md](references/reference-library.md)
- Final QA: [checklist.md](checklist.md)
- Attribution, license and source provenance: [SOURCES.md](SOURCES.md)

## Acceptance criteria

A panel is ready for review only when:
- [ ] its header reads as a separate banner and the title is editable;
- [ ] its body has a visibly non-rectangular or deliberately layered silhouette;
- [ ] geometric artwork is handled by transparent ImageLabels or an equivalent intentional composition;
- [ ] all dynamic text, data, slots and controls remain editable and functional;
- [ ] visual hierarchy, spacing, contrast and states are coherent;
- [ ] responsive behavior has been checked on more than one viewport;
- [ ] assets have traceable provenance and permitted usage;
- [ ] Studio/client validation and preview limitations are reported accurately.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill.
