# UI Motion Engine checklist

## Before implementation
- [ ] Read project instructions and inspect the actual UI framework/hierarchy.
- [ ] Identify trigger, semantic purpose, source/destination states and input modalities.
- [ ] Separate motion concerns from responsive layout, inventory domain, 3D viewing and broad UI architecture.
- [ ] Define named duration/easing/distance/scale/opacity/stagger tokens.

## Implementation
- [ ] Use TweenService for ordinary finite transitions.
- [ ] Ensure one intentional owner per instance-property pair.
- [ ] Define interruption, cancellation and repeated-trigger behavior.
- [ ] Check Completed PlaybackState before advancing choreography.
- [ ] Keep UI input/visibility/focus correct throughout transitions.
- [ ] Clean up tweens, connections, loops and temporary instances.
- [ ] Keep gameplay authority on the server.

## Accessibility and performance
- [ ] Respect GuiService.ReducedMotionEnabled and runtime changes.
- [ ] Provide non-motion feedback and no hover-only behavior.
- [ ] Bound simultaneous tweens and per-frame work.
- [ ] Use CanvasGroup only with clipping/texture-memory implications understood.
- [ ] Stop decorative loops when hidden or destroyed.

## Verification
- [ ] Test rapid open/close and repeated triggers.
- [ ] Test cancellation and reversal mid-transition.
- [ ] Test touch, mouse, keyboard and gamepad where relevant.
- [ ] Test reduced motion enabled before and during use.
- [ ] Test UI destruction/replacement while animations run.
- [ ] Profile on a lower-end/mobile device.
- [ ] Verify in Roblox Studio; do not infer Engine parity from web preview.
