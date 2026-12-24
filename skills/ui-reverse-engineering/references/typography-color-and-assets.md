# Typography, color and asset decisions

## Typography analysis

Record visible string and line breaks; apparent font family category (sans, rounded, condensed, display, mono, handwritten); weight/slant; approximate size relative to parent height; line height and baseline; color, outline, shadow and opacity; wrapping, truncation and alignment.

Do not claim the exact font from a raster screenshot unless source metadata or a unique glyph comparison supports it. Provide a ranked font shortlist with confidence. Check current Roblox FontFace availability and Creator Store font terms before selecting a custom font asset.

Keep regular interface copy editable in TextLabel. Rasterize only stylized lettering whose exact look is essential and cannot be reproduced acceptably with supported fonts/effects. If rasterized, document loss of localization, dynamic text and accessibility.

## Color sampling

Sample flat interior regions away from anti-aliased edges, gradients, shadows and transparency. For each token record RGB/hex, region and sample coordinates, whether it is a base fill/text/stroke/gradient stop/shadow, and confidence/alpha uncertainty.

A screenshot pixel may be the composite of a semi-transparent UI layer and background. Do not equate sampled pixel directly with BackgroundColor3 without knowing underlying surface and transparency.

Group colors into semantic tokens (surface, elevated surface, primary text, muted text, accent, success, warning, danger, outline, overlay) rather than hardcoding unrelated values.

## Asset inventory

For each image-like region identify semantic role (logo, icon, character art, currency, decorative frame, background), aspect ratio and visible bounds, transparency clues, reuse/tinting, replacement options, source, creator, license and upload permission.

Use white/neutral source images with ImageColor3 tinting only when the asset design supports recoloring. Preserve alpha and aspect ratio. Use spritesheets for repeated small icons only when source and atlas coordinates are known.

## Nine-slice and tiling

Nine-slice is useful for stretchable panels with protected corners and edges. Keep important details out of stretch zones. Tile is appropriate for repeatable texture patterns, not arbitrary artwork. For custom silhouettes, use layered ImageLabels rather than expecting UICorner or UIStroke to create diagonal or irregular geometry.

## Asset provenance

Creator Store:
- inspect creator and asset details;
- confirm asset can be used by intended experience/account;
- record permission state and terms;
- inspect included scripts before allowing them to run;
- never assume free means open-source or redistributable.

External images/fonts:
- check license and attribution;
- confirm commercial and derivative-work permissions;
- verify source-file redistribution limits;
- record exact URL and access date.

No external asset should be copied into the project merely because it appears in a reference screenshot.
