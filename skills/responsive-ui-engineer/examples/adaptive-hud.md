# Example: adaptive adventure HUD

## Goal
Keep essential status and primary actions visible on a phone while exposing more secondary information on wider screens.

## Hierarchy
- ScreenGui (CoreUISafeInsets)
  - SafeRoot (Frame, fills ScreenGui)
    - FullWidthStatus (Frame)
      - HealthGroup
      - ResourceGroup
    - SecondaryStatus (Frame)
    - PrimaryActions (Frame)

## Layout policy
- Phone portrait: stack health/resource groups, keep primary actions reachable, place secondary data behind a compact disclosure.
- Phone landscape: reduce vertical height and move secondary information to a side strip.
- Tablet: show two status groups in a row; retain action area.
- Desktop: allow secondary status to remain visible; cap content width.
- Console: expose focus states and gamepad prompts; do not depend on hover.

## Implementation outline
Use UIListLayout/UIFlexItem for flow, UIPadding for spacing, UISizeConstraint for the status panel and StyleQuery for visual compact/expanded variants. If the secondary region must be moved/reparented or navigation changes, use a small controller with explicit state and cleanup.

## Safe area
The interactive ScreenGui uses CoreUISafeInsets. A separate decorative background ScreenGui may use None if full-bleed art is required.
