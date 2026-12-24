# Example: adaptive settings panel

## Goal
Adapt a settings interface to screen size, preferred input and text-size preferences.

## Composition
- Wide: navigation list at left and selected settings page at right.
- Medium: narrower navigation plus content.
- Compact: category selector page, then one category at a time.
- Touch: visible labels and generous activation regions.
- Gamepad: explicit selection order, visible focus and controller prompts.
- Large text preference: rows expand vertically and wrap explanatory text.

## Native style approach
Use StyleSheet/StyleLink and StyleQuery:
- built-in viewport display-size queries for broad density changes;
- custom MinSize/MaxSize for the navigation container;
- PreferredInput for prompt/spacing variants;
- PreferredTextSize for typography/padding variants.

Use AutomaticSize and TextWrapped where content should grow. Do not use TextScaled as a substitute for a text layout strategy.

## Structural adaptation
If compact mode must replace split view with a category page, use a small controller or existing navigation system. Keep selected category and setting values in the existing state owner; do not reset settings when viewport changes.
