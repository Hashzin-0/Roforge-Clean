# Roblox rendering and property mapping

Use current Creator Hub documentation for exact class behavior. This table is a mapping guide, not a claim every feature is supported by the current Roforge registry or browser preview.

## Containers

- ScreenGui: on-screen interface under StarterGui/PlayerGui.
- SurfaceGui: UI rendered on a part/surface in the 3D world.
- BillboardGui: UI that faces the camera in world space.

A screenshot may not reveal which container is used. Ask or mark it unverified if world/camera context is absent. Do not assume a world-space interface is BillboardGui.

## Geometry and layers

- GuiObject.Position / Size: UDim2; separate Scale and Offset components.
- AnchorPoint: Vector2 pivot inside the GuiObject.
- ZIndex: render order among GuiObjects in the same relevant container.
- LayoutOrder: order within a layout.
- ClipsDescendants: clips child rendering to parent bounds.
- AutomaticSize: content-driven sizing; test with dynamic content.
- UIAspectRatioConstraint: protects desired aspect ratio.
- UISizeConstraint: bounds a GuiObject's size.
- UITextSizeConstraint: bounds text size when TextScaled is used.

Do not set multiple properties that compete to own geometry without a clear precedence rule.

## Appearance

- BackgroundColor3 / BackgroundTransparency: base surface.
- UICorner: rounded rectangle corner treatment.
- UIStroke: outline/stroke; inspect StrokeSizingMode and border behavior in the target engine.
- UIGradient: supported color/transparency gradient; do not assume radial or arbitrary mesh gradients.
- UIShadow: use only when class/API availability is verified for target Studio and registry.
- ImageColor3 / ImageTransparency: tint and opacity for image layers.
- ImageLabel.ScaleType: Stretch, Fit, Crop, Tile or Slice; choose based on asset intent.
- ImageLabel.SliceCenter / SliceScale: nine-slice boundary and edge scaling.
- ImageRectOffset / ImageRectSize: spritesheet region.

## Text

- TextLabel.FontFace / Font: choose a Roblox-supported font asset or built-in font.
- TextSize: fixed text size.
- TextScaled: scales text to available bounds and can reduce legibility; use only with deliberate bounds and tests.
- UITextSizeConstraint: min/max text size.
- TextWrapped / TextTruncate: wrapping/truncation policy.
- RichText: inline styling only; not a substitute for a font or complex text artwork.
- TextXAlignment / TextYAlignment / LineHeight: alignment and line spacing.

Roblox recommends AutomaticSize where content-driven sizing is appropriate and cautions against casually combining it with TextScaled. Prefer stable readable typography over matching a one-off screenshot by shrinking text.

## Nine-slice

For panels/buttons with corners or border detail that must stay intact while the center stretches, use ImageLabel/ImageButton with ScaleType.Slice and a correctly measured SliceCenter. Nine-slice does not create arbitrary vector geometry; it divides one source image into nine regions with different scaling behavior. Test corners and edge thickness at multiple target sizes.

## Native vs image layers

Keep interaction and editable data native. Put detailed art in ImageLabel/ImageButton. A typical hybrid card:
- Frame root;
- ImageLabel background/art;
- TextLabels for title, value and description;
- ImageLabel icon;
- TextButton or ImageButton for action;
- UICorner/UIStroke/UIGradient only where they reproduce the reference and are supported.

Avoid one flattened full-screen image when the user needs accessible text, dynamic values, selection, navigation or input.

## Registry and export caution

Roforge's class/property registry is partial. Verify requested class/property support before promising the editor can serialize/export it. Browser preview is not a substitute for Studio rendering, font metrics, safe-area behavior, rich text, nine-slice or runtime interaction.
