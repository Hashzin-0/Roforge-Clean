# Visual validation and mismatch diagnostics

## Controlled comparison

A meaningful comparison requires the same viewport dimensions/aspect ratio, crop and coordinate origin, orientation and safe-area configuration, UI state/data, UI scale/screenshot scale and camera perspective (for world-space UI).

If any differ, annotate the comparison rather than treating every pixel difference as an implementation error.

## Mismatch categories

Prioritize:
1. Composition: panel bounds, center of mass, margins and major alignments.
2. Structure: grouping, overlap, missing/extra regions, clipping and scroll viewport.
3. Typography: font category, size, weight, baseline, line breaks and text bounds.
4. Assets: wrong icon/art, crop, aspect ratio, transparency and tint.
5. Appearance: color, opacity, gradient, stroke thickness, corner radius and shadow.
6. Micro-detail: subtle offsets, tiny decorations and fine pixel differences.

Fix the largest visible mismatch with the widest impact first. Do not tune a 1px stroke while the main panel is 40px too wide.

## Mismatch log

| ID | Region | Expected | Actual | Severity | Likely cause | Evidence / next check |
|---|---|---|---|---|---|---|
| M-01 | Main panel | centered | shifted right | high | parent coordinate/anchor | compare parent bounds |
| M-02 | Header text | one line | wraps | medium | font metrics / width | inspect TextFits and TextBounds |
| M-03 | Card edge | crisp | blurred | medium | source resolution / resampling | inspect ImageLabel.ScaleType |

Severity reflects visual prominence, semantic importance and downstream impact.

## Pixel metrics

When image-diff tooling is available, use it as a diagnostic aid, not the only quality metric:
- alpha-aware absolute difference;
- mean absolute error / RMSE for broad comparison;
- SSIM or perceptual similarity for structural comparison;
- edge/contour comparison for panel and text bounds;
- region-specific crops for local diagnosis.

A global score can hide a serious local defect. Compare semantic regions separately and inspect raw difference images. Text anti-aliasing and engine rendering can create high pixel error despite acceptable visual equivalence.

Do not fabricate image-diff results when no comparison tool or original image is available.

## Roblox Studio validation

1. Rebuild at the reference viewport.
2. Use Studio Device Emulator for at least one narrower/wider viewport if responsive behavior is expected.
3. Compare text bounds, safe areas, clipping, image loading and input states.
4. Inspect Explorer hierarchy and property values, not only screenshot.
5. Verify dynamic text, empty/error states and localization if UI is data-driven.
6. Record exact Studio version/device cases where possible.

Roforge browser preview cannot certify Roblox engine parity. Report any test not performed.
