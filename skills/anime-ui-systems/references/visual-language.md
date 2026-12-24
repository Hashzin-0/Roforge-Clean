# Visual language and token system

## 1. Art direction

Anime-inspired is not one fixed style. Choose a deliberate sub-direction from the brief:
- **Action/battle anime:** high contrast, directional diagonals, impact accents, compact tactical status.
- **Fantasy/adventure anime:** warm parchment/metal/stone materials, ornamental framing, restrained glow.
- **Modern anime/simulator:** graphite surfaces, vivid accent colors, crisp cards, readable dense grids.
- **Gacha/collectible anime:** character art as focal point, rarity framing, controlled gradients and reveal hierarchy.
- **Soft/casual anime:** lighter surfaces, rounded geometry, gentle color, low visual noise.

Do not combine all directions at once. State the selected direction and why it supports the game's tone.

## 2. Semantic tokens

Define roles, not arbitrary per-screen colors.

| Token | Purpose | Example role |
|---|---|---|
| surface/base | primary background | deep graphite |
| surface/raised | cards and panels | elevated charcoal |
| surface/interactive | hover/pressed backgrounds | lighter surface |
| text/primary | main labels | high-contrast neutral |
| text/secondary | supporting labels | muted neutral |
| accent/primary | key action/brand | one signature hue |
| accent/secondary | secondary emphasis | complementary hue |
| status/success | confirmed action | green plus icon/text |
| status/warning | caution | amber plus label |
| status/danger | destructive/error | red plus clear message |
| rarity/common…legendary | item classification | consistent, documented palette |
| focus/outline | keyboard/gamepad focus | visible high-contrast outline |

Rarity color must never be the only way to identify rarity; add text, icon or shape.

## 3. Typography roles

Use roles such as:
- Display: rare, short, high-impact screen title.
- Screen title: feature heading.
- Section title: grouping label.
- Body: descriptions and explanations.
- Label: compact control text.
- Numeric: aligned stats, currency and timers.

Prefer Roblox-supported fonts and verify actual FontFace availability in Studio. Do not assume an external font can be used without import, permission and fallback. Avoid all-caps for long descriptions. Test long localized strings and non-Latin scripts.

## 4. Shape grammar

Choose a small shape vocabulary:
- angular plates and chamfers;
- rounded cards and pills;
- framed slots;
- ribbons/banners;
- thin separators;
- icon containers.

A coherent system can combine angular outer shells with quieter rectangular inner content. Reserve the most dramatic geometry for top-level identity and high-value moments. Refer to Anime Panels for constructing non-rectangular panel art in Roblox.

## 5. Depth and surface treatment

Use a controlled depth ladder:
1. background/world dim;
2. base surface;
3. raised card;
4. selected/focused surface;
5. foreground modal or notification.

For each layer, choose one or two cues: value contrast, stroke, shadow, gradient or offset plate. Avoid stacking glow + shadow + gradient + multiple strokes on every object. Roblox UI appearance modifiers include UIGradient, UIStroke and UICorner; check current engine support and rendering behavior before relying on them.

## 6. Iconography and artwork

Choose one icon family with consistent stroke weight, fill style, silhouette and optical size. Character artwork can be more detailed than utility icons, but should not make buttons ambiguous. Keep icon and label together for critical actions.

## 7. Density rules

- HUD: minimal, glanceable, gameplay-first.
- Inventory/shop: dense but grid-aligned and filterable.
- Character/progression: strong hierarchy for identity, level and stats.
- Reward/reveal: low information density during the reveal, then clear reward details.
- Settings: low decoration and high scanability.
- Modal: one decision, one dominant action, clear cancel route.

## 8. Visual QA

Inspect at thumbnail size, normal play size and phone size. Ask:
- Can the player identify the primary action in under a glance?
- Does every accent communicate a role?
- Is the title readable against artwork?
- Are disabled, selected, locked and error states distinguishable without relying only on color?
- Is the screen still recognizably part of the same game when all character artwork is hidden?
