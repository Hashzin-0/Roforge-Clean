---
name: anime-ui-systems
version: 1.0.0
description: Design complete, coherent anime-inspired Roblox UI systems across HUDs, navigation, panels, inventories, progression, rewards, shops, summons and responsive screen flows. Use when the request concerns a family of connected screens or a reusable visual system, not only one isolated panel.
license: MIT
compatibility:
  - Roblox Studio
  - Luau
  - Roforge UI document schema 1.0 (partial preview support)
tags:
  - roblox
  - ui
  - anime
  - design-system
  - hud
  - game-interface
  - responsive
entrypoint: SKILL.md
references:
  - references/system-architecture.md
  - references/visual-language.md
  - references/roblox-implementation.md
  - references/asset-research.md
  - references/screen-patterns.md
  - examples/README.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---

# Anime UI Systems — Roblox Skill

## Purpose and boundary

Design a **complete, internally consistent anime-inspired interface system** for a Roblox experience. The scope can include the in-game HUD, navigation, modal/popup language, inventory, character profile, stats, quests, shop, rewards, summon screens, settings, notifications and transitions between them.

The deliverable is not a moodboard or a collection of unrelated attractive panels. It is a reusable system with:
- a defined visual direction and design tokens;
- screen map, navigation and interaction states;
- reusable component families and layout rules;
- editable Roblox instance hierarchy;
- responsive behavior across supported devices;
- asset provenance and license records;
- a validation plan and explicit implementation limits.

### Relationship to other Roforge skills

- **Anime UI Systems (this skill):** owns the overall art direction, cross-screen consistency, screen architecture, navigation patterns, token system and composition rules.
- **Anime Panels:** owns the detailed construction of one angular/anime panel: independent slanted banner, non-rectangular body, layered ImageLabels and panel-specific geometry. Activate it as a supporting skill when a screen contains those panels; do not duplicate its panel recipes here.
- **UI Motion Engine (planned):** will own reusable animation/tween choreography. Until available, this skill specifies motion intent and uses official Roblox TweenService patterns only as needed.
- **3D Interactive UI:** owns world-space UI, SurfaceGui/BillboardGui, ViewportFrame and spatial camera/character behavior. Do not use this skill to decide 3D container mechanics.
- Gameplay systems, economy, inventory persistence and server authority remain in their own domains. UI must not become the source of truth for rewards, purchases or player data.

## Activation

Activate when the user asks for:
- a complete anime UI, anime game interface, UI overhaul or connected set of screens;
- a coherent anime visual identity across HUD, menus, inventory, shop, quests, profile, rewards or summons;
- reusable UI components, tokens, themes, screen architecture or navigation for an anime game;
- a screenshot/reference transformed into a consistent multi-screen Roblox UI system;
- an anime UI kit/design system that should be reused across multiple features.

Do not activate for:
- a single isolated angular panel with no cross-screen system requirement — use Anime Panels;
- a conventional minimal UI that merely contains anime character art;
- physical 3D terminals, holograms, fixed world-space screens or 3D model viewers — use 3D Interactive UI;
- requests limited to animation timing or tween implementation — use the motion specialist when available;
- gameplay/server logic disguised as a UI task.

When the scope is ambiguous, ask one focused question: is the target one panel or a connected interface system? If the user clearly describes multiple screens, proceed without asking.

## Non-negotiable principles

1. **System before screens.** Define visual tokens, component grammar, navigation and responsive rules before producing individual screens.
2. **One identity, multiple intensities.** HUD, menus and dialogs must feel related without sharing identical density or decoration.
3. **Information hierarchy outranks ornament.** Character art, glow, shards, gradients and texture must not obscure status, costs, objectives or primary actions.
4. **Dynamic content stays editable.** Use TextLabels, buttons, layout objects and data-driven containers for values and controls. Never bake changing text, prices, counters or progress into a single image.
5. **Separate art from behavior.** Decorative assets do not own hitboxes, business logic or authoritative game state.
6. **Use geometry deliberately.** Do not force every screen into a trapezoid. Use Anime Panels for geometric panel anatomy where suitable; preserve quiet, readable content zones.
7. **Design for actual Roblox viewports.** Account for safe insets, aspect ratios, touch, keyboard and gamepad; do not simply scale a 1920×1080 mockup.
8. **Accessibility is part of the visual system.** Contrast, readable type, focus indication, non-color state cues and reduced-motion alternatives are required.
9. **Asset rights are per asset.** A tutorial, portfolio image, free download or public URL does not grant reuse rights. Record source, creator, license, terms and Roblox asset ID.
10. **Server owns consequential state.** Purchases, rewards, odds, currency, inventory ownership and progression must be validated by the server.
11. **Preserve project architecture.** Inspect the existing UI tree, registry, modules, remotes, data flow and local rules before proposing code or hierarchy changes.
12. **Report evidence honestly.** A web preview is not Roblox Engine parity. Generated Luau is not tested until opened and exercised in Studio/client.

## Required workflow

### 1. Classify the product and user flow

Record:
- game genre and tone;
- target audience and intended emotional register;
- supported platforms and aspect ratios;
- core gameplay loop;
- screen inventory and entry/exit routes;
- primary actions and secondary actions;
- data displayed and its authoritative source;
- loading, empty, error, disabled, locked, selected and success states;
- localization and text expansion needs.

Do not invent game mechanics, currencies, rarity odds, prices, rewards or progression formulas. Mark assumptions explicitly.

### 2. Build a screen map

List screens and their relationships before styling. Typical groups:
- persistent HUD and quick navigation;
- primary feature screens (inventory, character, quests, shop);
- contextual overlays (reward, confirmation, tooltip, details);
- system screens (settings, help, error, reconnect);
- onboarding/tutorial.

Define which screens replace each other, which are overlays, which preserve underlying state, and how the player returns to gameplay. Avoid opening multiple competing modal layers without a clear stack policy.

### 3. Define design tokens

Create a concise token sheet:
- color roles (surface, elevated surface, text, muted text, accent, success, warning, danger, rarity);
- typography roles (display, screen title, section title, body, label, numeric/mono);
- spacing scale and alignment grid;
- corner/chamfer/angle vocabulary;
- border and shadow recipes;
- icon stroke/fill conventions;
- state colors and non-color indicators;
- motion duration/easing intent;
- minimum readable sizes per target viewport.

Use semantic roles rather than hard-coding arbitrary colors into every screen. Include dark/light or faction themes only when the brief needs them.

### 4. Define component families

Specify anatomy, variants, states, constraints and interaction contract for:
- primary/secondary/tertiary buttons;
- icon buttons and close controls;
- tabs and segmented navigation;
- item/character cards and slots;
- progress/XP/health/energy bars;
- rarity frames and badges;
- list rows, stat tiles and category filters;
- modal shells, banners and notifications;
- tooltips, confirmation prompts and empty states.

Every interactive component needs focus/hover/pressed/disabled/loading states where applicable. Every component must state whether it is decorative, interactive or data display.

### 5. Compose each screen

For each screen document:
- purpose and player question it answers;
- hierarchy and reading order;
- layout zones and safe area;
- reusable components and variants;
- data contract and dynamic fields;
- interactions and navigation destinations;
- state matrix;
- responsive changes;
- assets required and their provenance.

Do not copy a reference screenshot as a flattened screen. Reconstruct its design grammar while keeping dynamic and interactive elements editable.

### 6. Translate to Roblox instances

Use the actual class/property registry and Creator Hub docs. A typical on-screen tree:
```text
StarterGui
└── GameUI (ScreenGui)
    ├── HUDLayer (Frame)
    ├── NavigationLayer (Frame)
    ├── ScreenLayer (Frame)
    │   ├── InventoryScreen (Frame)
    │   ├── CharacterScreen (Frame)
    │   └── QuestScreen (Frame)
    ├── OverlayLayer (Frame)
    │   ├── ModalRoot (Frame)
    │   └── NotificationRoot (Frame)
    └── AccessibilityLayer (Frame)
```

This is a logical example, not a mandatory hierarchy. Separate ScreenGuis may be appropriate when DisplayOrder, lifecycle or independent enablement justify them. Use UIListLayout/UIGridLayout, UIPadding, UIAspectRatioConstraint, UISizeConstraint and UIScale only when they serve the intended behavior; layout objects can override manual Position/Size.

Use ImageLabels for artwork and irregular silhouettes, Frames for layout containers, TextLabels for text, and TextButtons/ImageButtons for input. Keep decorative layers non-interactive and define ZIndex deliberately.

### 7. Define interaction and authority

For every action, identify:
- input method and activation event;
- client-side immediate feedback;
- server request, if consequential;
- server validation and response;
- success/failure feedback;
- cancellation, timeout and duplicate-request behavior.

The client may display an optimistic visual state only if it can roll back on rejection. Never let the UI locally grant currency, items, rewards or ownership.

### 8. Responsive and accessibility pass

Use Studio Device Emulator for representative phone, tablet, desktop and console layouts. Test portrait/landscape where supported. Respect ScreenGui safe-area behavior and top bar. Check text wrapping, button hit areas, focus order, gamepad selection, color contrast and reduced motion.

### 9. Asset audit

Use [asset-research.md](references/asset-research.md). Prefer creator-direct free sources with explicit licenses when assets are genuinely reusable. If no anime-specific free asset has verified commercial terms, state that and create original vector/raster art rather than pretending a reference is free.

### 10. Validate and deliver

Run the checklist and evals. For implementation work inspect schema support, generate the hierarchy, validate document structure, review Luau and test in Studio/client. Deliver screen map, tokens, components, examples, asset ledger and limitations.

## Output contract

A substantial Anime UI Systems task should produce:
1. brief and assumptions;
2. screen map and navigation graph;
3. token sheet;
4. component inventory and states;
5. per-screen composition specs;
6. Roblox instance hierarchy and responsive rules;
7. asset ledger with license confidence;
8. validation checklist and known limitations.

A small exploratory request may produce only the relevant subset, but must not claim a complete system.

## Progressive disclosure

Read the focused reference for the current stage:
- [System architecture and screen map](references/system-architecture.md)
- [Visual language and design tokens](references/visual-language.md)
- [Roblox implementation](references/roblox-implementation.md)
- [Asset research and licensing](references/asset-research.md)
- [Screen patterns and states](references/screen-patterns.md)
- [Examples](examples/README.md)
- [QA checklist](checklist.md)
- [Sources and provenance](SOURCES.md)
- [Evaluation suite](evals/README.md)

## Acceptance criteria

- [ ] The scope is correctly classified as a connected system, not just one panel.
- [ ] Screen map and navigation are documented.
- [ ] Semantic tokens and component families are consistent.
- [ ] Dynamic content and controls remain editable Roblox instances.
- [ ] Each screen has purpose, hierarchy, data, actions and states.
- [ ] Responsive behavior is specified for supported devices.
- [ ] Keyboard/gamepad/touch and accessibility states are addressed.
- [ ] Asset sources and license status are recorded without unsupported claims.
- [ ] Server-authoritative actions remain server-authoritative.
- [ ] Roblox classes/properties are checked against current docs and actual project support.
- [ ] Studio/client validation is distinguished from browser preview and static inspection.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill.
