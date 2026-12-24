# Reconstruction workflow

## 1. Intake

Collect the highest-quality reference the user can provide. Prefer the original PNG/JPG or source Figma frame over a screenshot compressed by messaging or social platforms. Record source filename and dimensions; viewport/device and orientation if known; crop and visible device bezel; Roblox topbar/CoreGui; interaction state; container type if known; target devices; and whether the user needs an editable or visual-only result.

Never silently crop or stretch the source. Maintain an untouched original for comparisons.

## 2. Normalize

If the reference contains a phone frame or browser chrome, distinguish the physical viewport from the UI canvas. Identify likely safe insets and any Roblox CoreGui overlay. If the screenshot is perspective-skewed (photograph of a monitor), mark it low-confidence; do not apply pixel measurements until rectified or a direct capture is supplied.

Do not compare a 16:9 reference to a differently cropped viewport and call the difference a UI bug. Establish the same coordinate space first.

## 3. Decompose from outside inward

A useful segmentation order:
1. screen/canvas boundary;
2. full-screen backgrounds and overlays;
3. primary panels and navigation regions;
4. repeated cards, rows and columns;
5. text groups, buttons, icons and indicators;
6. borders, shadows, glows, gradients and decorative art.

Assign stable semantic IDs such as `header`, `mainPanel`, `currencyGroup`, `itemCard-01`, `primaryAction`. Do not name by raw color or arbitrary pixel coordinates.

For each region record parent region, rectangle, semantic purpose, observed text, visual style, z-order, likely clipping behavior, interaction affordance and confidence.

## 4. Evidence ledger

| Field | Meaning |
|---|---|
| ID / parent | Stable semantic identity and coordinate parent |
| Bounds | x, y, width, height in source pixels |
| Normalized bounds | Values relative to the direct parent |
| Observation | Visible fact or pixel measurement |
| Candidate mapping | Frame, TextLabel, ImageLabel, button, layout, modifier |
| Confidence | High / medium / low |
| Open question | What needs source access or Studio verification |

Confidence: high for clear edges, legible text and repeated geometry; medium for semantic mapping supported by repeated patterns; low for obscured edges, unknown font, hidden parent, crop, transparency or one static frame without interaction evidence.

## 5. Build order

Create canvas and safe-area reference; major panels and overlays; grouping and clipping; repeated structures; text hierarchy and icons; appearance modifiers and image art; interactive states; small decorative details.

Use temporary contrasting colors during hierarchy validation if helpful, then restore the measured palette. Keep the original screenshot as the baseline.

## 6. Implementation and handoff

Deliver the evidence ledger, Explorer tree, property table, asset map and unresolved assumptions before a large implementation. For small requests, combine them into one concise specification. Do not create a complex state machine when the reference only shows one static state.

For a large screen family, reconstruct one representative screen and one repeated component first. Validate the mapping, then apply the same component contract to the rest.

## 7. Boundary handoff

- Responsive UI Engineer: device variants, reflow, input modes and safe-area strategy.
- UI Motion Engine: timing, easing, spring behavior and transition orchestration.
- Roblox UI Architecture: shared components, state boundaries, screen navigation and module organization.
- Anime Panels: detailed custom geometric panel body and header treatment.
- 3D Interactive UI: physical world-space containers and interaction.
- 3D Item & Creature Viewer: ViewportFrame content after the surrounding visual specification exists.
