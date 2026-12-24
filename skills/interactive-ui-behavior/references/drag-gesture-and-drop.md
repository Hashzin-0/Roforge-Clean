# Drag, gestures and drop semantics

## Prefer UIDragDetector
UIDragDetector is a native 2D UI interaction primitive parented under a GuiObject. It supports TranslateLine, TranslatePlane, Rotate and Scriptable drag styles, response styles, axes, bounds and constraint functions. DragStart, DragContinue and DragEnd provide gesture lifecycle signals.

Use built-in settings for ordinary draggable panels, slider handles, spinners and constrained movement. Add custom code only for semantics that native settings do not provide, such as snapping, grid placement, target resolution or domain-specific drop acceptance.

## Slider contract
Define minimum/maximum, continuous versus stepped values, normalized representation, visual fill/handle mapping, drag bounds/axis, keyboard/gamepad adjustment, live-update versus commit-on-release, cancellation/restoration and persistence owner.

Clamp and quantize at one boundary. Avoid multiple sources of truth for handle position, fill size and numeric value. Prefer one canonical value and derive presentation.

## Drag-and-drop phases
    Idle -> Dragging -> CandidateTarget -> ValidTarget -> Dropped
                       |                 |
                       +-> InvalidTarget+
    Dragging -> Cancelled

Define source identity, candidate target, acceptance predicate, feedback, commit event and cancellation. UIDragDetector does not authorize a transfer or mutate inventory ownership. Domain validation belongs to the feature/service owner.

## Coordinate and hit testing
Use the coordinate space of the owning LayerCollector and target UI. Consider AbsolutePosition/AbsoluteSize, clipping, scrolling, ZIndex and overlay layers. A drop target may be partially or fully occluded. Verify hit testing in Roblox Studio rather than trusting a browser preview.

Do not implement a parallel raw pointer loop if UIDragDetector already provides the required behavior. If custom input is essential, track the initiating pointer and release/cancel path explicitly.

## Gesture conflicts
A press can become a drag after a movement threshold; define which action wins. Do not fire click activation after a drag has started. Consider multi-touch, touch cancellation, input ending outside the original GuiObject and modal/context changes during the gesture.
