# Visual language — Anime Panels

This guide defines a reusable visual system, not a single fixed template. The references in `reference-library.md` show variations; extract their design principles rather than copying their artwork.

## 1. Anatomy of the panel

| Layer | Role | Common treatment |
|---|---|---|
| Rear shadow plate | Separates panel from the game world | Near-black, larger than body, offset 8–20 px |
| Accent backplate | Adds direction and motion | Small orange/cyan/magenta fins or tabs protruding from edges |
| Main body | Establishes the panel silhouette | Charcoal quadrilateral, trapezoid, clipped rectangle or asymmetric polygon |
| Body texture | Adds visual density | Low-opacity halftone dots, diagonal lines or subtle grain |
| Inner lighting | Separates planes | Narrow gradient, edge highlight or soft glow used sparingly |
| Header shadow | Makes the banner appear raised | Dark plate offset down/right |
| Header banner | Carries title and visual identity | Slanted rectangle/trapezoid, often overlaps the upper body edge |
| Header accent | Distinguishes section or state | Thin colored stripe, halftone patch, shard or sparkle |
| Content field | Hosts information | Quiet dark/neutral surface with predictable alignment |
| Actions | Makes next step obvious | High-contrast CTA with distinct normal/pressed/disabled states |

The strongest reference panels use a clear silhouette first, then color, texture and detail. Do not start by decorating a plain rectangle with many effects.

## 2. Header-banner grammar

The banner is a signature element. Design it independently from the body.

Useful variants:
- **Cut-corner ribbon:** a broad plate with one or both ends cut diagonally.
- **Overhanging tab:** banner extends beyond the left or right edge of the body.
- **Layered title plate:** dark offset backing, colored face, narrow highlight and title text.
- **Split-color ribbon:** main fill plus a separate accent wedge or halftone region.
- **Energy shard:** asymmetrical edge or sparkle that points toward the panel title.

Rules:
- Keep the title baseline visually stable even if the banner is skewed.
- Do not rotate the TextLabel with the banner unless the visual reference clearly requires angled type.
- Keep enough horizontal padding for longer localized titles.
- Avoid collision with the close button; close controls belong to a separate interaction zone.
- A banner should be recognizable at thumbnail scale without relying on its text.

## 3. Body silhouette families

### Trapezoid
A top or bottom edge is angled, or side edges converge. Best for Rewards, Shop, Stats and quest windows. Use one strong directional cut rather than many unrelated angles.

### Chamfered plate
Corners are cut off with short diagonal edges. Good for tactical stats, upgrade menus and compact HUD cards. Keep the chamfer depth consistent.

### Offset polygon
A mostly rectangular body with one or more protruding tabs, missing corners or stepped edges. Good for modular screens and panels that need a larger content field.

### Layered shards
Multiple independent plates create an irregular silhouette. Use for high-energy summon screens, character selection and event panels. Limit the number of competing diagonals.

### Framed angular window
A dark outer plate and a slightly inset inner plate create a technical frame. Good for dense Stats/Inventory content where readability matters more than dramatic irregularity.

## 4. Color system

Choose one dominant hue, one structural neutral and one or two semantic accents. Example palettes are starting points, not mandatory presets.

| Direction | Structural colors | Accent | Best use |
|---|---|---|---|
| Orange / black | `#111214`, `#242629` | `#FF8A00`, `#FFC04A` | Rewards, event, claim |
| Electric blue | `#10141D`, `#242B38` | `#159BFF`, `#57D5FF` | Stats, ability, profile |
| Violet / magenta | `#100D19`, `#292036` | `#9A35FF`, `#F04CFF` | Summon, rarity, premium |
| Red / black | `#130D10`, `#2A171D` | `#F12C3D`, `#FF744D` | Quest, combat, danger |
| Cyan / graphite | `#0D171B`, `#202C31` | `#00C7E8`, `#63E8F4` | Tech, settings, codes |

Use color semantically and consistently. Do not assign a different accent to every card unless the information architecture requires it. A colored outline should indicate category, rarity, selection or action—not decoration without meaning.

## 5. Typography and hierarchy

Use two roles:
- **Display:** bold, compact, high-contrast title and key values.
- **Utility:** neutral sans-serif for descriptions, labels, prices, counters and long text.

Keep numbers aligned and comparable. Prefer consistent baselines, tabular numerals where available, and a restrained number of font families. Outline text only when the background requires separation. Never bake dynamic text into the panel PNG.

Hierarchy order:
1. Panel title.
2. Primary content/value.
3. Selected or featured item.
4. Supporting data and descriptions.
5. Primary CTA.
6. Secondary actions and decoration.

## 6. Texture and effects

Use halftone/Ben-Day dots, speed lines, diagonal hatch, radial burst, sparkles, grain and edge glow as accents. Keep the texture behind the content and lower its contrast under small text.

Recommended discipline:
- One dominant texture per surface.
- One glow treatment per focal area.
- Hard shadow for depth; soft glow only for energy or selected states.
- Avoid applying gradients, strokes and shadows to every element.
- Ensure the panel still reads when all texture layers are hidden.

## 7. Spacing and composition

Define a spacing unit (for example 4 or 8 px in the design canvas). Use consistent gutters, slot gaps, title padding and button heights. Reserve a safe content area away from the outer polygon cuts.

Use intentional asymmetry:
- align content to a stable inner grid even when the outer body is skewed;
- align the close button to a predictable corner;
- keep repeated slots uniform;
- allow the header to break the body silhouette, not obscure the content.

## 8. Visual QA questions

- Is the banner clearly separate from the body?
- Does the silhouette look designed, or like a rectangle with random pieces?
- Are all diagonal angles related?
- Is there a single dominant focal point?
- Can the panel be understood without its texture?
- Does the close button remain easy to find?
- Are the primary action and state colors consistent?
- Does the composition remain legible at phone scale?
