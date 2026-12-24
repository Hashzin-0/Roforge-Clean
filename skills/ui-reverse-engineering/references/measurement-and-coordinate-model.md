# Measurement and coordinate model

## Preserve the source coordinate space

Record screenshot width W and height H before resizing. A rectangle (x, y, w, h) normalized to the full image is:
- xScale = x / W
- yScale = y / H
- widthScale = w / W
- heightScale = h / H

For a child rectangle inside parent (px, py, pw, ph):
- xRel = (x - px) / pw
- yRel = (y - py) / ph
- wRel = w / pw
- hRel = h / ph

Use the direct parent. Normalizing every child to the full screenshot creates incorrect nested geometry when the parent itself is offset, scaled or clipped.

## AnchorPoint

For an anchor (ax, ay), position is the anchor location inside the measured rectangle:
- positionX = xRel + ax * wRel
- positionY = yRel + ay * hRel

For a centered anchor, use the rectangle center. For top-left anchoring, use the rectangle origin. A bottom-right or edge anchor is valid when the element must stay pinned or grow from that edge. Do not assume a centered anchor for every GuiObject.

## UDim2 selection

Scale describes a proportion of the parent. Offset describes pixels. Most practical interfaces mix both:
- Scale for large regions that should follow parent proportions;
- Offset for borders, fixed icon sizes, separators, deliberate text metrics and small padding;
- constraints for minimum/maximum sizes and aspect ratios;
- layouts for repeated items and content flow.

Do not prescribe Scale-only as a universal law. Choose representation based on the reference, expected device behavior and intended sizing owner. A screenshot from one resolution may not reveal the original Scale/Offset split. Mark it inferred until tested at a second viewport or original source is available.

## Safe areas and root offsets

A visible gap from the screen edge may be actual padding, ScreenGui.ScreenInsets/CoreGui safe area, a device notch/cutout, screenshot crop or parent container inset. Do not bake a likely system inset into every child. Separate system insets from design spacing and validate in Studio with the target device emulator.

## Repeated measurements

Measure repeated card width, height, horizontal/vertical gap, outer padding and row count. Compare repeated values; consistent measurements are evidence of a shared component/layout rule, but do not prove a particular Roblox layout class.

For a horizontal row with n items:
`total = n * itemWidth + (n - 1) * gap + leftPadding + rightPadding`.
Use this to detect measurement drift and estimate unknown gaps. For grids, account for incomplete final rows and responsive column count.

## Measurement quality

- Use the original file, not a scaled preview.
- Record fractional values before rounding.
- Keep units explicit: source pixels, normalized ratio, Roblox offset pixels or UDim scale.
- Do not infer a 1:1 mapping between source pixels and Studio absolute pixels unless viewport and capture scale are known.
- If anti-aliasing blurs an edge, record a measurement range rather than false precision.
- If an element is partly obscured, measure visible bounds and mark hidden extent unverified.
