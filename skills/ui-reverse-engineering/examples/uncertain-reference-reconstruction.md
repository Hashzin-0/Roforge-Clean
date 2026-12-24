# Example — incomplete and uncertain reference

## Evidence

A compressed 720×1280 image shows a centered modal partly obscured by a notification. The bottom edge is cropped and the font is heavily anti-aliased.

## What can be stated

- Observed: modal title, visible left/right edges, two buttons and a dark overlay.
- Measured: visible modal width and title position in the captured crop.
- Inferred: a centered Frame root, two button instances and a dim overlay behind it.
- Unverified: modal height, hidden close button, ScreenGui inset, button click behavior, original font and responsive behavior.

## Safe reconstruction plan

1. Ask for the original screenshot or another state before claiming exact dimensions.
2. Build the visible modal region with provisional bounds.
3. Mark the hidden bottom region as an estimate and do not invent unseen controls.
4. Use an available Roblox font that approximates the visual style; record alternatives.
5. Create a close/dismiss action only if the product requires it, not because it is assumed to exist in the source.
6. Capture a Studio screenshot at the same viewport and compare visible regions only.
7. Keep the evidence ledger and revise low-confidence entries when better evidence arrives.

## Example confidence report

| Decision | Confidence | Reason |
|---|---|---|
| Modal has a dark surface | high | clear interior pixels |
| Modal is centered horizontally | high | visible equal side margins |
| Modal uses UIListLayout for buttons | low | one static image cannot prove layout implementation |
| Exact font is Gotham | low | raster sample is too compressed |
| Modal height | low | lower edge is cropped |
