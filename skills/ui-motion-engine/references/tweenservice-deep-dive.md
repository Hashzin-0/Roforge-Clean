# TweenService engineering reference

## Native model

TweenService:Create(instance, tweenInfo, goalProperties) returns a Tween. TweenInfo controls duration, easing style, easing direction, repeat count, reverses and delay. The goal table must contain properties supported by the target instance and compatible value types.

TweenService is suitable for properties such as numbers, booleans, CFrame, Rect, Color3 and other supported datatypes. For GUI, common targets include Position, Size, Rotation, BackgroundTransparency, TextTransparency, ImageTransparency, UIStroke properties and CanvasGroup group properties where supported.

## Anchor and coordinate design

- Set AnchorPoint before deriving a movement target.
- Prefer scale-based UDim2 for screen-relative destinations.
- Use offsets when the design requires a deliberate pixel correction, not as a substitute for responsive layout.
- Pair animated size with UIAspectRatioConstraint when the visual must retain a fixed ratio.
- Test constraints and layout objects together; a UIListLayout/UIGridLayout may control Position or Size and conflict with a manual tween.

## Property ownership and conflicts

Roblox cancels the earlier tween if a second tween targets the same property on the same instance. Multiple tweens may run concurrently when they animate different properties.

Recommended policy:
- one active owner per instance-property pair;
- replace/cancel intentionally when a new state supersedes the old one;
- never let a hover tween race a selection tween on the same Size or BackgroundColor3;
- use a dedicated UIScale for press/hover scale when layout Size must remain owned by a layout;
- keep references to active tweens and release them after completion or cancellation.

## Cancel, Pause and Completed

- Cancel stops playback and resets tween progress variables, but does not restore the animated property to its original value.
- Pause preserves progress and can resume from that point.
- Completed fires when the tween finishes or is cancelled. Inspect its PlaybackState argument; a cancelled transition is not a successful sequence stage.
- A completed tween can be replayed; define whether to recreate it or reuse it based on the desired start state and current properties.

Never use Completed:Wait() in a flow that can be cancelled without checking the returned playback state. Prefer explicit callbacks/state and cancellation-aware sequence control.

## UIPageLayout

Use UIPageLayout when sibling pages and native page navigation match the interaction. Its Animated, TweenTime, EasingStyle and EasingDirection configure page changes. Confirm layout ownership, touch/gamepad behavior and page lifecycle. The current API reference notes that assigning Spring or Bezier to UIPageLayout.EasingStyle emits a warning and leaves the property unchanged. Do not assume the same enum values are supported by every animation API.

## CanvasGroup

CanvasGroup can animate an entire subtree with GroupTransparency or GroupColor3. It also flattens descendants, always clips descendants, and consumes extra texture memory. Use for bounded groups with stable dimensions; do not wrap an entire complex HUD in CanvasGroup by default. Confirm ZIndexBehavior and test quality-level/device limits.

## Common failure patterns

- Tweening a property that a layout object controls.
- Reusing a tween after the target's start state changed unexpectedly.
- Creating a new tween on every pointer movement without cancelling/reusing ownership.
- Waiting on completion without checking cancellation.
- Leaving UI visible but transparent and still interactive.
- Animating only transparency while failing to disable input on a closing modal.
- Assuming Cancel restores the original property.
- Treating a UI preview in a web editor as proof of Roblox Engine parity.
