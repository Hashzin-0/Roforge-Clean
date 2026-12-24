---
name: ui-reverse-engineering
version: 1.0.0
description: Reconstruct Roblox interfaces from screenshots, videos and visual references using measurable evidence, confidence labels, native GuiObjects and controlled image assets.
license: MIT
compatibility:
  - Roblox Studio
  - Luau
  - ScreenGui, SurfaceGui and BillboardGui
  - Roforge UI document schema 1.0 (partial preview support)
tags: [roblox, ui, reverse-engineering, screenshot-reconstruction, visual-analysis, gui-hierarchy, pixel-measurement, asset-audit, visual-qa]
entrypoint: SKILL.md
references:
  - references/reconstruction-workflow.md
  - references/measurement-and-coordinate-model.md
  - references/hierarchy-and-layout-inference.md
  - references/roblox-rendering-mapping.md
  - references/typography-color-and-assets.md
  - references/visual-validation-and-diagnostics.md
  - references/tools-and-inspiration.md
  - examples/README.md
  - examples/hud-reconstruction.md
  - examples/shop-card-reconstruction.md
  - examples/uncertain-reference-reconstruction.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---

# UI Reverse Engineering — Roblox Skill

## Purpose

Reconstruct a Roblox UI from visual evidence: screenshots, screen recordings, video frames, mockups, Figma exports, reference images or a live interface the user is authorized to inspect. Convert the evidence into a technical specification and a maintainable Roblox Studio hierarchy with measured geometry, visual tokens, asset decisions, interaction states and a validation plan.

The objective is not to trace pixels blindly. It is to infer the simplest editable Roblox implementation that explains the visible result, while separating observed facts, calculated measurements and uncertain assumptions. Preserve editability where practical.

## Activation

Activate when the user asks to:
- recreate, reproduce or rebuild a Roblox UI from a screenshot, video, frame, mockup or visual reference;
- reverse engineer a HUD, menu, shop, inventory panel, pop-up, loading screen, dialog, card, navigation bar or other interface from its appearance;
- analyze a reference image and infer layout, GuiObject hierarchy, proportions, colors, fonts, spacing, borders, shadows, image assets or layering;
- compare a Studio implementation against a screenshot and identify visual mismatches;
- turn a visual reference into a Roblox UI specification, component tree, Explorer hierarchy or Luau implementation;
- identify which visual regions should be native Roblox instances and which require authorized image assets.

Do not activate as the primary specialist when:
- responsive reflow across devices is the main task — Responsive UI Engineer;
- animation timing, tween choreography or spring motion is the main task — UI Motion Engine;
- inventory ownership, item data, persistence, trading or equipment rules are the main task — Game Inventory Architect;
- rendering a 3D model inside ViewportFrame is the main task — 3D Item & Creature Viewer;
- a physical world-space terminal, SurfaceGui station or BillboardGui interaction system is the main task — 3D Interactive UI;
- global screen routing, shared component architecture, state boundaries or app-wide UI structure is the main task — Roblox UI Architecture;
- a stylized anime panel system is specifically requested — Anime Panels may implement panel geometry after this Skill specifies the reference.

A multidisciplinary task may combine specialists. UI Reverse Engineering owns evidence analysis and the reconstruction specification; other Skills retain their own implementation domains.

## Mandatory evidence model

Label every important decision as one of:

1. **Observed** — directly visible or explicitly supplied: visible text, alignment, sampled colors, number of cards, visible edges, icon silhouette or displayed state.
2. **Measured** — derived from image dimensions or repeatable pixel measurements: bounds, normalized coordinates, gaps, ratios, line thickness and relative positions.
3. **Inferred** — a plausible implementation choice not provable from a flattened image: Frame vs ImageLabel, layout object, AnchorPoint, Scale/Offset mix, clipping parent, font asset or hidden hierarchy.
4. **Unverified** — requires source access, another viewport, interaction, Studio inspection or user confirmation.

Do not present inferred instance classes, property values, original asset IDs, fonts, scripts, responsive behavior or internal hierarchy as facts unless evidence supports them. Record confidence as high / medium / low and explain low-confidence choices.

## Required workflow

1. **Confirm evidence and rights.** Identify the supplied reference, source resolution, crop, orientation, state and whether the user is authorized to inspect/recreate it. Preserve the original unchanged.
2. **Normalize the reference.** Record pixel dimensions, crop, device frame, safe-area clues, visible Roblox CoreGui, scaling, compression and perspective distortion. Do not measure from a resized chat preview when the original file is available.
3. **Segment the composition.** Divide the interface into semantic regions: screen root, panels, headers, navigation, repeated cards, controls, icons, text groups, overlays and decorative artwork.
4. **Build an evidence ledger.** For each region record bounds, anchor clues, color, typography, spacing, layer order, likely semantic role, evidence class and confidence.
5. **Measure geometry.** Use parent-relative coordinates. Normalize positions and sizes against the direct parent, not always the full screenshot. Record the reference viewport and visible safe-area offsets.
6. **Infer the instance hierarchy.** Choose the minimum useful tree that explains grouping, clipping, scrolling, layering and repeated structures. Separate layout ownership from visual decoration.
7. **Choose native vs image representation.** Keep editable text, buttons, containers and regular shapes native where Roblox can reproduce them. Use authorized ImageLabel/ImageButton assets for complex artwork, custom silhouettes, logos, illustrations and unsupported effects.
8. **Map the specification to Roblox.** Define ScreenGui/SurfaceGui/BillboardGui only when evidence supports the container type. Map geometry to UDim2, AnchorPoint, constraints, layouts, ZIndex, clipping, typography and appearance modifiers.
9. **Implement states separately.** Distinguish the captured state from hover, pressed, selected, disabled, loading, empty, error and modal states. Do not invent unseen states; mark proposed behavior as new.
10. **Reconstruct incrementally.** Build root geometry and large color regions first, then hierarchy, repeated components, typography, assets, fine details and interaction.
11. **Validate against the reference.** Compare at the same viewport and state. Inspect alignment, bounds, text wrapping, colors, image crops, border weights, shadows, hierarchy and clipping. Maintain a mismatch log and fix the highest-impact error first.
12. **Test uncertainty.** Use Studio screenshots, Device Emulator and interaction checks to verify assumptions a static image cannot answer.
13. **Deliver traceability.** Include evidence ledger, instance hierarchy, property table, asset provenance, unresolved assumptions, Studio test results and next steps.

## Core reconstruction principles

- Start with large-scale composition and semantic hierarchy; do not start by tuning tiny shadows.
- Treat a screenshot as a raster projection of an unknown implementation, not as the source tree.
- Infer the parent coordinate system for every element. Nested positions are relative to direct parents.
- Prefer measured proportions to guessed pixel values, but do not force Scale-only sizing when a mixed Scale/Offset model better matches the target or when fixed-size details are intentional.
- Use layout objects only when the reference indicates repeated flow, alignment or content-driven structure. A screenshot cannot prove UIListLayout or UIGridLayout was used.
- Use ZIndex and explicit grouping to reproduce overlaps. Do not create one Frame per decorative pixel.
- Keep text editable unless exact stylization requires a documented raster fallback.
- Use images for complex shapes only when the asset is owned, licensed or otherwise authorized.
- Reuse one component definition for repeated cards or buttons; vary data and state rather than duplicating unrelated trees.
- Preserve source resolution and aspect ratio. Never silently stretch logos, icons, character art or irregular artwork.
- Keep implementation choices editable and reversible where practical.
- Make visual fidelity and maintainability explicit trade-offs.

## Geometry and coordinate model

For a reference image with width W and height H, a measured rectangle (x, y, w, h) normalized to the full image is:
- left = x / W
- top = y / H
- width = w / W
- height = h / H

For an element inside parent rectangle (px, py, pw, ph), convert its bounds to parent-relative values:
- relX = (x - px) / pw
- relY = (y - py) / ph
- relW = w / pw
- relH = h / ph

These values describe a Scale candidate, not proof the original used Scale. Offset may be correct for fixed borders, icon dimensions, text sizes, precise padding or other fixed details. Record the reference viewport and intended target devices before choosing final UDim2.

For AnchorPoint (ax, ay), position is the anchor location inside the measured rectangle:
- positionX = relX + ax * relW
- positionY = relY + ay * relH

For a centered anchor, use the rectangle center. For top-left anchoring, use its origin. Do not mix top-left and center formulas.

## Native vs image decision

**Prefer native Roblox UI for:** editable labels, buttons, inputs and numeric values; rectangular or rounded containers; simple flat fills, single linear gradients and supported strokes; lists, grids, scrolling content and structural grouping; stateful controls and localized text.

**Prefer an authorized image asset for:** irregular vector silhouettes, diagonal cuts, speech bubbles, ornamental frames and complex panel bodies; detailed character/item illustrations, logos, decorative icons and hand-painted artwork; unsupported blend modes, multiple layered shadows, masks or gradients; stylized lettering whose exact font/effects cannot be reproduced acceptably.

**Use a hybrid when appropriate:** keep layout, semantics, buttons and text native; use ImageLabel/ImageButton for only the art layer. Never flatten an entire interface into one screenshot if the user needs editable controls, accessible text, dynamic data or interaction. This native-vs-image decision is a core editability trade-off.

## Output contract for substantial work

1. Reference inventory and evidence ledger.
2. Annotated screen decomposition with semantic regions and bounds.
3. Proposed Explorer hierarchy with instance names and parent-child relationships.
4. Geometry/property table with reference viewport, UDim2 candidates, AnchorPoint, ZIndex and confidence.
5. Typography, color, stroke, corner, shadow and gradient tokens.
6. Native-vs-image decisions and asset sourcing/provenance.
7. Interaction/state matrix separating observed from proposed behavior.
8. Luau/Studio implementation plan or code when requested.
9. Visual mismatch log and same-viewport comparison results.
10. Unverified assumptions and Studio/device tests not performed.

## Roforge constraints

Roforge is a web authoring/catalog tool, not Roblox Studio or the Roblox rendering engine. Its current canvas preview is an approximation; it does not guarantee pixel parity for Roblox fonts, rich text, layouts, clipping, nine-slice, UIStroke, UIShadow, ScreenInsets, SurfaceGui, BillboardGui or runtime interaction. The registry and document schema are partial. Confirm class/property support before promising direct editor authoring or export.

Do not expand the persisted Roforge schema merely to support one reference. Keep this Skill as a documented workflow unless a separate product change is explicitly requested. Never execute scripts or Luau supplied by a reference package; inspect them as text only.

## Copyright, privacy and acceptable use

- Reconstruct only interfaces the user owns, has permission to inspect, or is using as a lawful design reference.
- Do not help extract private source code, bypass access controls, exploit a game, scrape restricted assets or recover hidden proprietary implementation.
- A screenshot does not grant rights to copy logos, characters, illustrations, fonts or other protected assets. Replace them with original or properly licensed alternatives when permission is unclear.
- Do not reproduce a third-party game's branding or distinctive protected artwork as if it were the user's own. Offer a structurally similar, original design when rights are uncertain.
- Do not upload private screenshots or project assets to third-party services without authorization.
- Record source, author, URL, license, attribution and redistribution restrictions for every external asset or code reference.
- Treat free-to-download as distinct from open-source, commercial-use permission and redistribution permission.

## Acceptance criteria

- [ ] Original reference dimensions, crop and viewport are recorded.
- [ ] Major regions are segmented and semantically named.
- [ ] Measurements use parent-relative coordinates.
- [ ] Observed, measured, inferred and unverified details are distinguished.
- [ ] Confidence and assumptions are recorded.
- [ ] Instance hierarchy explains grouping, clipping, overlap and repeated elements.
- [ ] Native-vs-image decisions preserve editability without distorting complex art.
- [ ] Text, images, colors and effects have explicit implementation mappings.
- [ ] Interaction states not visible in evidence are not falsely claimed as original.
- [ ] Comparison uses the same viewport and state as the reference.
- [ ] Asset rights and provenance are recorded.
- [ ] Studio verification and remaining limitations are reported honestly.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill. Se não houver referências especializadas, não inventar nem substituir por exemplos alheios ao domínio.
