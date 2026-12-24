# Roblox layout primitives and sizing ownership

## UDim2 and AnchorPoint
UDim2 combines scale and offset per axis. Scale is relative to the parent; offset is pixels. Avoid offset for the entire screen composition. AnchorPoint defines the point of the GuiObject used by Position; it does not change parent layout rules.

## Layout structures
- UIListLayout: ordered horizontal/vertical flow, wrapping and flex behavior. It owns sibling Position and may influence size.
- UIGridLayout: uniform grid cells; FillDirectionMaxCells can control count. Useful for collection cards when equal cells are appropriate.
- UITableLayout: table semantics where arbitrary wrapping would break row relationships.
- UIPageLayout: pages with transitions; use for page navigation, not as a generic responsive engine.
- UIFlexItem: grow/shrink behavior within supported UIListLayout flex contexts.
- UIPadding: parent-relative inner spacing.
- ScrollingFrame: scroll when content cannot reasonably fit; use AutomaticCanvasSize where content/layout owns canvas extent.

Do not set child Position/Size manually while a layout owns those properties. Understand precedence between layout, flex, constraints and AutomaticSize.

## Constraints
- UISizeConstraint: bounds absolute size with MinSize/MaxSize.
- UIAspectRatioConstraint: preserves width/height ratio; can override layout sizing. Use for square slots, icons, portraits or thumbnails.
- UITextSizeConstraint: bounds TextScaled font size. Roblox warns against MinTextSize below 9.
- UIScale: multiplies rendered size of a GuiObject and descendants; useful for controlled global/local scaling but does not reflow information architecture.

## AutomaticSize
AutomaticSize sizes a parent from descendant content. X/Y/XY have different behavior. Text objects grow vertically with TextWrapped; constraints and parent limits affect results. AutomaticSize and layouts can cooperate, but flex-basis/cross-axis behavior changes how child size is interpreted.

Avoid cyclic dependencies such as parent height determined by child while child height is scaled from parent. Establish one sizing authority per axis.

## Scrolling
Use ScrollingFrame when information genuinely exceeds available space. Ensure:
- CanvasSize/AutomaticCanvasSize matches content ownership;
- UIListLayout/UIGridLayout controls child flow;
- scroll direction is intentional;
- scrollbars and clipping are considered;
- important controls are not trapped below unreachable/overlapping regions;
- empty/loading/error states have sensible dimensions.

## Practical sizing decision
1. Does the object need a fixed aspect ratio? Add UIAspectRatioConstraint.
2. Does it need absolute min/max bounds? Add UISizeConstraint.
3. Does content determine bounds? Consider AutomaticSize.
4. Are siblings repeated? Use UIListLayout/UIGridLayout.
5. Does content exceed space? Use ScrollingFrame.
6. Does the subtree need uniform scaling? Consider UIScale only after reflow.
