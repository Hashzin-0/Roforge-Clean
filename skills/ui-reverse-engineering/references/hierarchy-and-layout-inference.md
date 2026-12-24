# Hierarchy and layout inference

A flattened image does not expose Explorer parents, layout objects, constraints or scripts. Infer the smallest hierarchy that explains the visible composition and preserve uncertainty.

## Parent and grouping clues

Possible evidence for a parent-child relationship:
- children move/scale together across multiple reference sizes;
- a common clipping boundary masks all child edges;
- shared scrolling or repeated content region;
- common background, border or panel treatment;
- shared visibility/interaction state;
- consistent internal padding.

One screenshot alone rarely proves parentage. If two objects overlap but lack movement evidence, their common parent remains an implementation choice.

## Candidate instance mapping

| Visual role | Candidate Roblox instances | Notes |
|---|---|---|
| Rectangular surface | Frame | Editable fill, transparency and rectangular bounds |
| Styled text | TextLabel | Editable, localizable text and FontFace |
| Clickable text control | TextButton | Native activation and selection affordances |
| Image control | ImageButton | Image-backed interaction |
| Decorative image | ImageLabel | Non-interactive artwork |
| Scroll region | ScrollingFrame | Only when overflow/scroll affordance is evidenced or required |
| Repeated vertical/horizontal items | UIListLayout | Candidate when spacing and ordering repeat |
| Repeated grid | UIGridLayout | Candidate when rows/columns are regular |
| Content spacing | UIPadding | Candidate when repeated inner padding is visible |
| Rounded corners | UICorner | Only for supported rounded-rectangle treatment |
| Border/outline | UIStroke | Border and text outline where compatible |
| Color treatment | UIGradient | Supported gradient treatment |
| Aspect preservation | UIAspectRatioConstraint | Protects desired aspect ratio |
| Size bounds | UISizeConstraint / UITextSizeConstraint | Evidence-based min/max constraints |
| Layered visual group | CanvasGroup | Useful for group transparency/effects; do not infer from a screenshot alone |

## Layout object inference

A regular row or grid may be produced by manual Position values, UIListLayout/UIGridLayout, flex layout or a component framework. A static screenshot cannot distinguish these. Choose a layout object when content is repeated/dynamic or maintainability is requested; otherwise use explicit geometry if it is the simplest faithful result.

Do not combine competing geometry authorities. When a layout owns child order and size, avoid independently setting child Position/Size at runtime unless the API contract supports it.

## ZIndex and clipping

Use ZIndex for visual stacking and ClipsDescendants for a genuine clipping boundary. Distinguish intentional overlay, card/image crop, scroll viewport, masked artwork, full-screen dim layer and shadow extending outside its parent.

If shadows extend outside a panel, setting ClipsDescendants on that panel may cut them off. Put shadows in a parent layer or use an asset if required.

## Reusable component inference

Repeated geometry, typography and decoration suggest a reusable component. Model one canonical component with explicit data and visual states. Do not duplicate each repeated item as a unique bespoke hierarchy unless its structure differs.

## Semantic names

Use stable names describing purpose, not coordinates or appearance. Keep visual identity in properties/tokens. Avoid names derived from untrusted image text or arbitrary external identifiers.
