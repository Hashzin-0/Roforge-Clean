# Animation, transitions and performance

Use motion to communicate appearance/materialization, focus/selection, confirmation/rejection, loading/progress, panel transitions and item inspection. Choose duration/easing by purpose; idle loops must be subtle and interruptible.

## Tools
- TweenService for finite transitions.
- AnimationController/Animator for rigs in supported contexts.
- ParticleEmitter, Beam, Trail and Highlight when effects reinforce state.
- RunService only for continuous behavior that cannot be expressed with tweens/tracks.
- UserInputService / ContextActionService for input routing where appropriate.

Verify API signatures against Creator Hub before relying on less familiar properties/classes.

## Performance
- No RenderStepped connection per UI element.
- Prefer one managed controller for continuous panel effects.
- Pause idle effects when hidden, out of range or not selected.
- Avoid constantly changing properties that trigger expensive SurfaceGui/BillboardGui redraws.
- Limit transparent layers, particle counts and cloned rigs.
- Use event-driven state updates rather than polling.
- Disconnect events and destroy temporary effects.

Each transition defines initial/target state, duration/easing, interruption behavior, close-mid-transition behavior and cleanup. Offer reduced/disabled decorative motion when appropriate.
