# Example: responsive collection grid

## Goal
Present collectible cards with consistent image ratios and useful card dimensions as the viewport changes.

## Hierarchy
- ScreenGui
  - CollectionPanel
    - Header
    - ScrollingFrame (AutomaticCanvasSize = Y)
      - UIPadding
      - UIGridLayout
      - Card templates (each with UIAspectRatioConstraint)

## Layout policy
- Small viewport: fewer columns and a scrollable one/two-column collection.
- Medium viewport: two/three columns depending on card minimum width.
- Large viewport: expand columns but cap card width and collection content width.
- Preserve card aspect ratio; never stretch creature artwork.
- Keep sort/filter accessible; move secondary controls to a compact menu only if primary workflows remain obvious.

## Grid strategy
Use UIGridLayout with deliberate CellSize/CellPadding and FillDirectionMaxCells where appropriate. If column count must change with local panel width, use StyleQuery for style-only variants or a controller that recalculates grid parameters on AbsoluteSize changes. Avoid listening every frame.

## Data ownership
This example describes presentation only. Inventory contents, sorting semantics, ownership and equipped state belong to Game Inventory Architect/domain systems.
