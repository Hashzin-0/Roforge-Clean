# Roblox implementation — geometry, layers and behavior

This guide covers the Roblox-side implementation. For engine behavior, the official Creator Hub links in [reference-library.md](reference-library.md) take precedence over examples and community tutorials.

## 1. Why ImageLabels solve non-rectangular geometry

Roblox GUI objects are laid out in rectangular bounds. A `Frame` cannot become an arbitrary trapezoid or polygon by setting a property. Use an `ImageLabel` with transparent pixels around the desired silhouette:
- the GuiObject still has a rectangular bounding box;
- the image's alpha channel makes only the polygonal artwork visible;
- `BackgroundTransparency = 1` prevents an unwanted rectangular backing;
- `ImageTransparency` controls the whole image opacity;
- `ImageColor3` can tint a white/grayscale asset, subject to the source artwork's alpha and color.

Create separate images for body, shadow, header, accent wedges and textures when those parts need independent movement, tinting or state changes.

## 2. Instance responsibilities

| Instance | Use in this style | Avoid |
|---|---|---|
| `ScreenGui` | Screen-level container | Putting all layout logic in one LocalScript |
| `Frame` | Transparent logical containers, rectangular content surfaces, hitbox holders | Trying to draw arbitrary polygons |
| `ImageLabel` | Polygon silhouettes, textures, shadows, shards and decorative art | Baking changing text/data into the image |
| `ImageButton` | Clickable image-shaped control | Relying on transparent pixels for precise hit testing |
| `TextLabel` | Editable title, labels, values and descriptions | Rasterizing dynamic text |
| `TextButton` | Editable text CTA and accessible interaction | Making decorative art the only click target |
| `UIStroke` | Stroke around GuiObject bounds or text glyphs | Expecting it to trace ImageLabel alpha contours |
| `UIGradient` | Gradients on supported GUI objects | Assuming it creates polygon geometry |
| `UICorner` | Rounded utility controls where the style needs them | Applying to every angular plate |
| `UIAspectRatioConstraint` | Preserving the ratio of artwork/cards | Locking an entire responsive panel when its content must reflow |
| `UIListLayout` / `UIGridLayout` | Repeated rows and slots | Hand-positioning a large repeated collection |
| `UIPadding` | Inner content margins | Using padding to fake diagonal clipping |
| `UIScale` / size constraints | Controlled scaling and bounds | Stacking competing scaling strategies |
| `CanvasGroup` | Group-level transparency/effects where required | Using many large groups without checking memory/render cost |

## 3. Suggested hierarchy and ZIndex plan

Example logical tree:

```text
ScreenGui
└── PanelRoot (Frame, BackgroundTransparency=1)
    ├── ShadowPlate (ImageLabel, decorative)
    ├── AccentLeft / AccentRight (ImageLabels, decorative)
    ├── BodyShape (ImageLabel, main silhouette)
    ├── BodyTexture (ImageLabel, transparent texture)
    ├── HeaderShadow (ImageLabel)
    ├── HeaderShape (ImageLabel)
    ├── HeaderHalftone (ImageLabel)
    ├── HeaderTitle (TextLabel)
    ├── ContentRoot (Frame, BackgroundTransparency=1)
    │   ├── ContentLayout (UIGridLayout / UIListLayout)
    │   ├── DynamicLabels (TextLabels)
    │   └── InteractiveControls (TextButtons / ImageButtons)
    └── CloseButton (ImageButton)
```

This tree is conceptual. Use the actual parent/child and ZIndex behavior supported by the selected ScreenGui and its descendants. Set a deliberate ZIndex ordering; don't rely on insertion order or accidental ties. Decorative images should not intercept input. Keep the close button and primary actions above decorative layers.

## 4. Alpha and image preparation

- Export irregular silhouettes as PNG with a real transparent alpha channel.
- Inspect edges against both light and dark backgrounds; remove matte/halo artifacts.
- Keep important geometry away from the image canvas edge to prevent accidental clipping.
- Use a source ratio close to the final displayed ratio.
- Keep text and numeric values out of the raster artwork.
- Prefer grayscale/white texture masks when the same pattern should be tinted in several themes.
- Keep an asset manifest with file name, dimensions, author, source, license/terms, upload owner and Roblox asset ID.
- Do not upload or embed a third-party asset until its usage terms are checked.

## 5. 9-slice: use selectively

Nine-slice divides an image into nine regions so corners and edges can scale differently from the center. It is useful for frames whose corners and borders should remain intact. It does **not** automatically preserve the angle of a trapezoid or a complex diagonal outline. Test `ScaleType = Slice`, `SliceCenter` and `SliceScale` on the actual art in Studio. If the diagonal becomes distorted, use a fixed-ratio image or separate pieces instead.

## 6. Layout, responsiveness and safe area

- Use `Scale` for proportional placement and `Offset` for controlled pixel detail; choose a consistent strategy rather than mixing arbitrary offsets.
- Use `AnchorPoint` intentionally for anchored edges and centered panels.
- Use `UIAspectRatioConstraint` on artwork whose shape must not distort.
- Use `UISizeConstraint` or adaptive layouts when a panel would become excessively large or small.
- Use `UIGridLayout` and `UIListLayout` for repeated content; content should adapt without manually repositioning every slot.
- Respect Roblox safe insets and the top bar. Don't cover Core UI.
- Check narrow phone aspect ratios, landscape and portrait if the game supports both.
- Provide scrolling or alternate composition when a dense desktop layout cannot fit on mobile.

Do not treat any single pixel size as a universal Roblox requirement. Test using Studio's Device Emulator and actual target devices.

## 7. Input and hitboxes

The visible image and clickable area are separate concerns:
- use a dedicated `TextButton`/`ImageButton` or transparent hitbox;
- keep hitboxes rectangular and predictable even if the art is irregular;
- set decorative objects non-interactive;
- support touch and gamepad selection when the experience supports them;
- don't make hover the only way to discover or activate a control;
- maintain adequate spacing between adjacent controls.

## 8. Performance and maintainability

- Reuse shared texture assets and tint them where appropriate.
- Avoid dozens of tiny image layers if a single well-designed asset would achieve the same result.
- Avoid unnecessarily large transparent canvases and excessive full-screen translucent layers.
- Use CanvasGroup only when its group-level behavior is needed; validate performance on lower-end devices.
- Keep visual assets separate from game logic. The UI layer should display state; server-side systems remain authoritative for rewards, purchases, stats and inventory.
- Do not trust client-only reward claims, purchases or currency changes.

## 9. Roforge-specific caveats

Roforge currently has a partial class/property registry and an approximate web preview. Before relying on any property, inspect the current registry and schema. If the preview does not support an effect, do not silently replace it with a misleading approximation. Preserve supported source data and validate the exported result in Roblox Studio.
