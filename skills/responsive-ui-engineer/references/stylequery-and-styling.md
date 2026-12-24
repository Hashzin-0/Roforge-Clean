# StyleQuery, StyleSheet and responsive styling

## Native conditional styling
Roblox UI Styling includes StyleSheet, StyleLink, StyleRule and StyleQuery. StyleQuery conditions behave similarly to container/media queries and can adapt styles to container dimensions, aspect ratio, preferred input, preferred text size, viewport display size and reduced motion.

A StyleLink connects a StyleSheet to a ScreenGui/UI tree. One StyleSheet applies to a given tree. Inspect existing styling before introducing another StyleSheet.

## Built-in selectors
Common selectors include:
- @ViewportDisplaySizeSmall
- @ViewportDisplaySizeMedium
- @ViewportDisplaySizeLarge
- @PreferredInputTouch
- @PreferredInputGamepad
- @PreferredInputKeyboardAndMouse
- @ReducedMotionEnabledTrue / @ReducedMotionEnabledFalse

The engine also supports preferred text size selectors. Verify exact selector names in the current Studio Style Editor and docs.

## Custom StyleQuery conditions
- MinSize / MaxSize: parent GuiBase2d.AbsoluteSize thresholds.
- AspectRatioRange: parent width/height range.
- PreferredInput: UserInputService.PreferredInput match.
- PreferredTextSize: GuiService.PreferredTextSize match.
- ReducedMotionEnabled: GuiService.ReducedMotionEnabled match.
- ViewportDisplaySize: GuiService.ViewportDisplaySize match.

A query is active when all configured conditions match. It selects conditional StyleRules; it does not itself rearrange the Instance hierarchy or implement custom interactions.

## Authoring workflow
1. Create or inspect the project's StyleSheet and StyleLink.
2. Establish base styles that work acceptably by default.
3. Add built-in queries for broad global conditions.
4. Add custom size/aspect queries on the component that needs local adaptation.
5. Set only properties that differ in each conditional rule.
6. Test query boundaries with Device Emulator and manual container resizing.
7. Verify rules compose predictably when multiple queries match.

## Example selector strategy
- Base: compact content card with standard spacing.
- ViewportDisplaySizeMedium: wider padding and secondary metadata visible.
- ViewportDisplaySizeLarge: expanded content plus side detail.
- PreferredInputTouch: larger hit-area/padding and visible action labels.
- Custom WidePanel: apply when panel MinSize meets its content requirement.

Actual rule names and property values are project-specific.

## When to use Luau instead
Use a controller if the interface must reparent/reorder content, switch navigation models, mount/unmount optional regions, move secondary actions into a menu, alter data presentation structure or implement behavior not expressible through style properties.

Do not write a runtime breakpoint controller merely to change colors, padding or visibility when StyleQuery already handles it.

## Compatibility
StyleQuery was announced as fully released in May 2026. It is current Roblox UI Styling functionality, but projects targeting older engine versions or older export pipelines must verify compatibility. Do not assume Roforge's current registry/schema can serialize StyleSheet/StyleQuery yet.
