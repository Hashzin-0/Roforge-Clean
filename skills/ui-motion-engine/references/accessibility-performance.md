# Accessibility and performance

## Reduced motion is a first-class mode

Roblox exposes GuiService.ReducedMotionEnabled. When true, the player prefers UI motion effects to be reduced or removed.

Implement a policy that can be changed at runtime:
- movement/large translation: snap to destination or replace with a subtle fade;
- scale bounce/overshoot: remove or sharply reduce;
- repeated pulses/parallax/ambient loops: stop;
- progress/reward feedback: preserve the information using stable state, text/icon and restrained feedback;
- transitions that communicate hierarchy: retain a clear non-motion alternative.

Listen for changes to ReducedMotionEnabled rather than sampling it only once at startup. The final state and interaction must be identical regardless of motion preference.

## Performance budget

- Prefer native TweenService for ordinary finite transitions.
- Avoid per-frame loops for simple property interpolation.
- Keep active concurrent tweens bounded; avoid animating every descendant independently.
- Use CanvasGroup selectively because it flattens content, clips descendants and consumes texture memory.
- Avoid excessive blur, transparency layering, large animated gradients and full-screen particle-like UI effects on low-end devices.
- Stop idle loops when the UI is hidden, not selected or no longer relevant.
- Disconnect events and destroy temporary instances.
- Test on lower graphics quality and mobile hardware, not only a desktop Studio session.

## Accessibility and input

- Motion must not be the only way to identify selection, error, success or urgency.
- Do not depend on audio alone; provide visual feedback.
- Do not depend on hover alone; support touch, keyboard and gamepad.
- Preserve readable content and stable control positions during transitions.
- Avoid flashing, rapid repeated scale pulses and disorienting full-screen movement.
- Provide skip/cancel where a long reveal delays access to important controls.

## Verification

Measure behavior rather than relying on subjective feel alone: repeated triggers do not multiply loops or connections; hidden screens stop nonessential motion; reduced-motion changes take effect while the screen is open; frame-time and memory do not degrade with many animated items; and input remains responsive during and after transitions.
