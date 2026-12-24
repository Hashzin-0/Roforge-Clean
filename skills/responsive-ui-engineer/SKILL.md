---
name: responsive-ui-engineer
version: 1.0.0
description: Design, audit and implement adaptive Roblox UI layouts across viewport sizes, aspect ratios, orientations, safe areas, text preferences and input modes.
license: MIT
compatibility: [Roblox Studio, Luau, Roblox UI Styling / StyleQuery, Roforge UI schema 1.0 partial]
tags: [roblox, ui, responsive-design, adaptive-layout, cross-platform, mobile-ui, safe-area, stylequery, accessibility]
entrypoint: SKILL.md
references:
  - references/responsive-principles.md
  - references/layout-primitives.md
  - references/stylequery-and-styling.md
  - references/safe-areas-and-screen-containers.md
  - references/input-and-accessibility.md
  - references/testing-and-device-matrix.md
  - references/libraries-assets-inspiration.md
  - examples/README.md
  - examples/adaptive-hud.md
  - examples/responsive-collection-grid.md
  - examples/adaptive-settings-panel.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---

# Responsive UI Engineer — Roblox Skill

## Purpose
Specialist in adaptive layout and cross-device usability for Roblox interfaces. Convert fixed-screen designs into coherent UI that reflows, resizes and changes interaction affordances according to available space, aspect ratio, orientation, safe insets, preferred input and accessibility settings.

Deliver an evidence-based responsive specification and, when requested, maintainable Studio/Luau implementation with a device test matrix.

This Skill is independent. It does not own motion choreography, inventory domain/data architecture, 3D model viewing, screenshot reconstruction or broad project-wide UI architecture.

## Activation
Activate for:
- adapting HUDs, menus, shops, inventory screens, dialogs or panels to phones, tablets, laptops, desktop monitors, TVs or consoles;
- responsive/reflowing layout, portrait/landscape adaptation, breakpoint strategy or container-aware UI;
- StyleQuery, StyleSheet, StyleLink, ViewportDisplaySize or PreferredInput;
- UDim2 scale/offset strategy, UIScale, UISizeConstraint, UIAspectRatioConstraint, UIFlexItem, UIListLayout, UIGridLayout, AutomaticSize or scrolling canvas sizing in responsive contexts;
- safe-area/top-bar overlap, notches, cutouts or ScreenInsets;
- adapting controls, navigation, touch targets, gamepad focus, prompts and text density to input modes;
- auditing clipping, overflow, overlap, illegible text, unreachable controls or fixed-pixel layouts;
- building device-emulation, orientation and viewport test plans.

Do not activate as primary when the task is chiefly:
- TweenService, springs or transition choreography — UI Motion Engine;
- inventory data model, ownership, sorting, filters, equip rules, persistence or economy — Game Inventory Architect;
- ViewportFrame, camera orbit, model rendering or creature inspection — 3D Item & Creature Viewer;
- recreating a reference screenshot/video — UI Reverse Engineering;
- broad component architecture, screen routing, shared state or app-wide boundaries — Roblox UI Architecture.

Anime UI Systems may define art direction and screen family; this Skill owns adaptive behavior and layout rules. Combine Skills only when the task genuinely crosses responsibilities.

## Required workflow
1. Inspect the actual project: instructions, hierarchy, ScreenGui settings, layouts, constraints, UI styles, input handling, fonts, assets, dependencies and tests. Do not assume Roact, React-Lua, Fusion, Knit, Reflex, Rojo or Wally.
2. Inventory supported devices, viewport sizes, aspect ratios, orientations, input modes, text preferences, safe areas and gameplay context.
3. Audit the baseline at representative sizes. Find overflow, clipping, overlap, illegible text, unreachable controls, excessive whitespace, obscured gameplay and broken scrolling.
4. Choose layout strategy. Prefer parent-relative sizing, layout containers, automatic sizing and constraints. Use StyleQuery for conditional styling where it fits. Use Luau only for structural changes or behavior styles cannot express.
5. Define breakpoints by content: when the current composition stops fitting. Prefer container AbsoluteSize and StyleQuery MinSize/MaxSize for local components; use global ViewportDisplaySize for broad variants.
6. Specify composition per class: what reflows, stacks, collapses, scrolls, moves to overflow, changes navigation pattern or disappears. Preserve task priority.
7. Implement text and touch behavior. Respect GuiService.PreferredTextSize; avoid clipping and microscopic text. Provide touch-appropriate controls and input-specific prompts. Keep keyboard/gamepad focus usable.
8. Protect safe areas. Select ScreenGui.ScreenInsets intentionally. Separate full-bleed decorative backgrounds from interactive controls when they require different insets.
9. Validate using Studio Device Emulator at actual resolutions and Controller Emulator. Test portrait/landscape, safe areas, PreferredInput and larger text settings.
10. Report evidence: tested resolutions/input modes, unsupported combinations, performance observations and unverified behavior. Browser preview is not Roblox Engine validation.

## Core principles
- Responsive design changes composition, not just scale.
- Layout responds to available parent space and content; device labels are secondary hints.
- Preserve information hierarchy and primary actions.
- Use fluid sizing for flexible regions and bounded offsets for minimum/maximum usability.
- Preserve aspect ratio only where distortion is unacceptable.
- Prefer reflow, wrapping, scrolling or navigation changes over shrinking everything.
- Avoid a single global UIScale as the entire strategy.
- Keep controls/text legible at the largest supported text preference.
- Treat touch, mouse/keyboard and gamepad as different interaction modes.
- Test safe areas and top-bar collisions.
- Portrait may require a different information architecture, not merely a narrower landscape layout.
- Avoid resize polling loops; use built-in layouts/styles and property change signals.

## Decision framework

### Fluid geometry first
- Use UDim2 scale for relationships to parent dimensions.
- Use offset for deliberate fixed details (borders, small icons, separators, precise padding), not entire screen composition.
- Combine scale with UISizeConstraint to bound components.
- Use UIAspectRatioConstraint for images, icons, square slots, portrait cards and content that must not distort.
- Set AnchorPoint deliberately.
- Use UIListLayout, UIGridLayout, UITableLayout, UIPageLayout, UIPadding and UIFlexItem when their semantics fit.
- Use AutomaticSize for content-driven containers, with explicit bounds and careful layout interaction.
- Use ScrollingFrame.AutomaticCanvasSize when content should scroll.

### Native styling queries
Prefer Roblox UI Styling / StyleQuery for conditional style changes:
- built-in @ViewportDisplaySizeSmall, @ViewportDisplaySizeMedium and @ViewportDisplaySizeLarge;
- built-in @PreferredInputTouch and @PreferredInputGamepad (plus keyboard/mouse);
- preferred text size and reduced-motion selectors where relevant;
- custom StyleQuery conditions: MinSize, MaxSize, AspectRatioRange, PreferredInput, PreferredTextSize, ReducedMotionEnabled and ViewportDisplaySize.

StyleQuery changes style rules; it does not automatically redesign hierarchy or implement arbitrary interaction. Use structural Luau logic only when composition or behavior must change.

### Breakpoints
- Prefer content-driven thresholds based on minimum space needed.
- Use local container queries when a panel can be embedded in different parent sizes.
- Use global Small/Medium/Large for broad variants, not as a replacement for actual layout measurement.
- Define exact ranges; test boundaries and prevent contradictory rules.
- Do not assume Roblox display-size categories equal CSS pixel widths.

### Input adaptation
Use UserInputService.PreferredInput. Do not rely only on TouchEnabled, KeyboardEnabled or GamepadEnabled: hybrid devices can change preferred input during play.
- Touch: direct, reachable controls; no hover-only affordance.
- Keyboard/mouse: pointer hover, shortcuts and concise tooltips where useful.
- Gamepad: visible focus, directional navigation and button prompts.
Preserve action semantics across input modes.

### Text and content
- Prefer stable TextSize, TextWrapped and AutomaticSize for content-driven labels.
- Respect GuiService.PreferredTextSize.
- TextScaled ignores PreferredTextSize; avoid for ordinary on-screen text unless bounded and tested.
- If using TextScaled, constrain with UITextSizeConstraint and verify every size.
- Avoid AutomaticSize and TextScaled together on the same text object unless specifically tested; Roblox recommends avoiding this combination.
- Test long localized strings, player-generated names and empty/loading/error states.

## Engineering rules
1. Never assume one reference resolution or device ratio represents every player.
2. Do not hardcode phone/tablet/desktop sizes as universal truth.
3. Do not apply global UIScale without bounds and content reflow tests.
4. Do not manually set Position/Size on children whose geometry is owned by a layout unless supported by that layout API.
5. Do not combine conflicting sizing authorities (layout, AutomaticSize, constraints, explicit runtime sizing) without documenting precedence.
6. Do not use ScreenInsets.None for interactive controls that may be obscured.
7. Do not infer current input mode solely from physical device capability.
8. Do not hide essential actions on small screens; move them to accessible navigation/overflow.
9. Do not truncate critical labels or rely on color/size alone to convey state.
10. Do not use TextScaled as a universal overflow fix.
11. Do not use unbounded RenderStepped/Heartbeat loops to monitor viewport size.
12. Do not assume browser preview proves Roblox layout, safe-area or input behavior.
13. Keep gameplay authority and persistent state in existing services; responsive presentation is client-side.
14. Do not introduce a UI framework solely to gain breakpoints when native primitives suffice.
15. Verify Studio/engine availability before targeting older projects.

## Recommended architecture
Use only boundaries justified by the project:
- Responsive tokens: spacing, compact/regular/expanded density, max content widths and thresholds.
- StyleSheet/StyleLink: declarative visual variants and conditional styling.
- Layout components: list/grid/flex/page/scroll structures with explicit sizing ownership.
- Adaptive controller: only for structural reflow or behavior styling cannot express.
- Input presentation adapter: prompts/focus/touch affordances derived from PreferredInput.
- Safe-area containers: separate full-bleed decoration and safe interactive content.
- Device test matrix: reproducible viewport/input/accessibility cases.

## Studio workflow
Prefer configuring properties and StyleQueries directly in Studio when designers should tune layout. Name/group StyleQuery and StyleRule instances consistently. Document exact conditions. Use LocalScripts only for structural reflow, alternate navigation or behavior not expressible in styles. Expose validated designer-tunable attributes only if the project already has a configuration convention. Never execute arbitrary code from attributes.

## Roforge constraints
- Roforge's UI registry/schema and browser preview are partial. Confirm class/property support before claiming StyleQuery, StyleSheet, UIFlexItem or safe-area settings can be authored/exported by the editor.
- Browser preview does not reproduce Roblox layout resolution, safe areas, CoreGui insets, PreferredInput, device emulator behavior or all text rendering.
- Do not silently expand the persisted schema for responsive rules. Propose a versioned schema change only when explicitly requested and justified.
- Exported Luau is a draft until reviewed and tested in Studio.
- Examples are instructional; never execute untrusted scripts.

## Progressive disclosure
- [Responsive principles](references/responsive-principles.md)
- [Layout primitives](references/layout-primitives.md)
- [StyleQuery and styling](references/stylequery-and-styling.md)
- [Safe areas and ScreenGui](references/safe-areas-and-screen-containers.md)
- [Input and accessibility](references/input-and-accessibility.md)
- [Testing and device matrix](references/testing-and-device-matrix.md)
- [Libraries, assets and inspiration](references/libraries-assets-inspiration.md)
- [Examples](examples/README.md)
- [Checklist](checklist.md)
- [Sources](SOURCES.md)
- [Evals](evals/README.md)

## Acceptance criteria
- [ ] Supported devices, orientations, input modes and text preferences are explicit.
- [ ] Layout hierarchy and sizing ownership are understood.
- [ ] Breakpoints are justified by content/container requirements.
- [ ] ScreenInsets and safe-area behavior are intentional.
- [ ] Primary actions remain reachable on every supported layout.
- [ ] Text remains legible with preferred text-size settings and long content.
- [ ] Touch and gamepad interaction are first-class.
- [ ] StyleQuery or runtime adaptation is selected for a documented reason.
- [ ] No competing layout/constraint/AutomaticSize ownership remains.
- [ ] Device Emulator and Controller Emulator tests are recorded.
- [ ] Unverified Engine behavior and unsupported cases are disclosed.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill.
