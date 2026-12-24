# Responsive design principles

## Responsive is composition, not zoom
A narrow viewport changes what can fit at once. Shrinking a desktop sidebar, toolbar, grid and typography together often produces tiny controls rather than a usable mobile interface. Prefer deliberate composition changes:
- Expanded: persistent navigation, multi-column content, secondary information visible.
- Regular: fewer columns, narrower sidebars, reduced secondary detail.
- Compact: stacked sections, collapsible navigation, one primary column, contextual actions and scrolling.

These are semantic modes. Do not hardcode them to a particular phone/tablet model.

## Establish content constraints
For each component, determine minimum width for labels/actions, minimum height for readable rows, maximum width before lines become too long, aspect-ratio invariants, wrapping/scrolling/collapse options and essential vs optional content.

Set a breakpoint where the current composition no longer satisfies those constraints. Prefer a container's AbsoluteSize over global screen size for reusable widgets.

## Fluid geometry
- Scale is relative to parent size; offset is pixel-based.
- Use scale for flexible panels, columns and screen-relative placement.
- Use offset for borders, icon sizes and deliberate small fixed details.
- Use UISizeConstraint to clamp component dimensions.
- Use UIAspectRatioConstraint only for elements that must retain ratio.
- Use AnchorPoint to establish stable positioning.
- Use UIPadding and layout instances instead of manually positioning every sibling.

## Reflow patterns
- Sidebar → top/bottom navigation or drawer.
- Multi-column → two-column → one-column grid.
- Persistent detail pane → modal/detail page on compact layouts.
- Wide toolbar → primary actions plus overflow menu.
- Dense data table → stacked cards or horizontally scrollable table when semantics permit.
- HUD secondary indicators → grouped/collapsible panel.
- Large settings page → section list plus one focused section on small screens.

## Avoid false responsiveness
A UI is not responsive merely because all objects have Scale values, one UIScale changes with viewport, the canvas is clipped less often, the same desktop layout becomes smaller, or it looks correct in a single Studio viewport.

## Test transition boundaries
Test just below, at and just above each custom threshold. Check long content, localization, player names, empty lists, loading states and error messages. Use actual device emulator resolutions rather than relying only on aspect ratio.
