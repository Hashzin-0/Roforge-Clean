# Tools, libraries and inspiration

Research snapshot: 2026-12-08. These are candidates for evaluation, not mandatory dependencies. Prefer the smallest tool that answers the current problem.

## Measurement and image inspection

- Native image editor/viewer: inspect dimensions, crop, alpha and pixel samples. Preserve original.
- Figma: useful for drawing measured bounding boxes, creating semantic layers, comparing variants and maintaining design tokens. A screenshot placed in Figma remains raster evidence; it does not reveal the original Roblox hierarchy.
- ImageMagick: open-source command-line image processing for crop, resize, channel inspection and difference images. Review current license and install from official project: https://imagemagick.org/
- OpenCV: open-source computer vision for edge/contour analysis, segmentation experiments and image alignment. It does not understand Roblox semantics automatically: https://opencv.org/
- SSIM/perceptual metrics: useful for comparing image regions, not a replacement for human inspection of text, interaction and semantics.

Do not upload private project screenshots to third-party web tools without permission.

## Figma-to-Roblox converters

- [figrbx](https://github.com/thynomex/figrbx): MIT-licensed open-source Figma + Studio converter; supports native instances and reports approximations. README describes a local Node bridge and Roblox OAuth/API-key image upload. Inspect security, token storage, local HTTP exposure, generated Luau, permissions and maturity before installation.
- [xtrair/figma-to-roblox-ui](https://github.com/xtrair/figma-to-roblox-ui): MIT-licensed Skill with useful measurement formulas and native/image decision guidance. Its Scale-only and centered-anchor rules are opinions for a particular workflow, not universal engine requirements.
- [Rawblocky converter](https://github.com/Rawblocky/RobloxPlugin-FigmaToRoblox): archived MIT project; historical reference only.
- [Blockprint](https://devforum.roblox.com/t/plugin-blockprint-figma-to-roblox-ui-importer-now-completely-free/5003455): recent DevForum announcement, but license was not verified in this review.
- [RoImport](https://roimport.com/): product site for Figma-to-Roblox conversion; current terms and data handling should be checked before use.

These converters begin with structured Figma layers. They do not automatically solve screenshot segmentation, unknown font identification, hierarchy inference or proof of source behavior.

## Studio UI inspection and component tools

- [UI-X](https://github.com/ShakAsante/ui-x): MIT project describing conversion of existing Roblox UI into reusable components. Verify current release, dependencies, supported frameworks and plugin source before installing.
- [Roblox UI Design Starter Guide](https://devforum.roblox.com/t/ui-design-starter-guide/53461): community introduction to image scaling and nine-slice.
- [Creator Store](https://create.roblox.com/docs/production/creator-store): official source for Roblox assets, fonts, UI elements and plugins. Verify creator, asset permissions, scripts and license.

## Inspiration process

Use references to identify patterns rather than copy protected art:
1. collect multiple examples from the same interface category;
2. compare hierarchy, information density, card anatomy and navigation;
3. extract reusable structural patterns and semantic tokens;
4. create original assets and naming;
5. record attribution and distinguish inspiration from copied material.

Do not install a converter solely because a video demonstrates a polished result. Inspect source code, dependencies, network behavior, permission scopes, generated scripts and maintenance status first.
