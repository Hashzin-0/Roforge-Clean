# Anime Panels — shipping checklist

## Visual structure
- [ ] Header is a separate banner and overlaps/docks to the body intentionally.
- [ ] Body silhouette is trapezoidal, chamfered, polygonal or deliberately layered.
- [ ] Rear shadow, accent tabs, body and header have a clear depth order.
- [ ] All angles and cuts belong to a consistent geometry family.
- [ ] Close control is easy to locate and does not collide with the title.

## Content and interaction
- [ ] Dynamic text, values, icons, prices and progress remain separate editable instances.
- [ ] Repeated slots use a layout or data-driven pattern.
- [ ] Primary action is visually dominant; secondary actions are quieter.
- [ ] Selected/locked/claimed/disabled/loading/error states are distinguishable.
- [ ] Hitboxes are predictable and do not depend on transparent decorative pixels.
- [ ] Touch and gamepad behavior are covered when relevant.

## Roblox implementation
- [ ] Image assets have clean alpha edges and correct aspect ratio.
- [ ] 9-slice is used only when the image is designed for it.
- [ ] ZIndex and clipping are intentional.
- [ ] Decorative images do not intercept input.
- [ ] Safe area/Core UI is respected.
- [ ] No unsupported property or class is assumed to exist in the current Roforge registry.
- [ ] Luau export is reviewed and tested in Studio, not assumed correct from generation alone.

## Responsive and performance
- [ ] Tested in Studio Device Emulator on desktop and a narrow phone viewport.
- [ ] Text remains readable; no slot or CTA is clipped.
- [ ] Dense content scrolls/reflows instead of shrinking to illegibility.
- [ ] Image count, transparent surface area and CanvasGroup use are reasonable.
- [ ] At least one real client/device test is performed before release where possible.

## Provenance
- [ ] Every third-party asset has creator, source, license/terms and asset ID recorded.
- [ ] Reference screenshots are linked, not copied into the repository.
- [ ] No paid asset/tutorial is presented as free.
- [ ] No game logo, character art or protected vector is reused without permission.

## Delivery report
- [ ] State what was built and which reference informed the design.
- [ ] Separate preview validation from Roblox Studio/client validation.
- [ ] List unsupported features, assumptions and remaining work.
