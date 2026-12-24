# UI Reverse Engineering — checklist

## Before analysis
- [ ] Confirm permission to inspect and recreate the reference.
- [ ] Preserve the original file and record its pixel dimensions.
- [ ] Record crop, aspect ratio, device frame, visible safe areas and captured state.
- [ ] Identify compression, scaling or perspective that could distort measurements.

## Evidence and decomposition
- [ ] Segment the screen into semantic regions.
- [ ] Record each region's parent, bounds, alignment, spacing and layer order.
- [ ] Label details Observed, Measured, Inferred or Unverified.
- [ ] Assign confidence and record the reason for uncertainty.
- [ ] Measure children relative to their direct parent.
- [ ] Distinguish repeated component patterns from one-off decoration.

## Roblox mapping
- [ ] Select the correct container only when evidence supports it.
- [ ] Define AnchorPoint and UDim2 deliberately.
- [ ] Assign geometry ownership to explicit properties or layout objects.
- [ ] Decide native versus authorized image representation for every major region.
- [ ] Preserve text editability and localization where possible.
- [ ] Configure ImageLabel ScaleType, aspect ratio and SliceCenter when relevant.
- [ ] Configure UIStroke, UIGradient, UICorner, UIPadding and constraints only where supported.
- [ ] Establish ZIndex and ClipsDescendants for overlaps and masks.
- [ ] Keep behavior and gameplay authority separate from visual reconstruction.

## Assets and legal
- [ ] Record creator, source URL, license, attribution and redistribution limits.
- [ ] Verify Roblox asset permissions for images and fonts.
- [ ] Do not assume free assets are open-source.
- [ ] Do not extract protected logos, character art or private assets without permission.
- [ ] Inspect third-party plugin code and dependencies before installation.

## Visual QA
- [ ] Compare at the same viewport, crop and UI state.
- [ ] Check large geometry before micro-details.
- [ ] Check text size, wrapping, baseline, truncation and font substitution.
- [ ] Check colors, gradients, border thickness, corners and shadows.
- [ ] Check image crop, alpha edges, aspect ratio and nine-slice distortion.
- [ ] Check overlap, clipping, scrolling and input hit areas.
- [ ] Maintain a mismatch log with severity and evidence.
- [ ] Test uncertain behavior in Roblox Studio.
- [ ] Report devices, states and assumptions not tested.
