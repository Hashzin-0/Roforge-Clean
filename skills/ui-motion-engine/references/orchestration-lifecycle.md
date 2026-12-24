# Transition orchestration and lifecycle

## Model transitions as stateful operations

For each animated component define current semantic state, requested destination, active tweens and owned properties, transition generation/token, completion/cancellation behavior, and cleanup owner. A transition should be safe when requested repeatedly, reversed midway, superseded by another state or destroyed while running.

## Recommended lifecycle

1. Capture the intended stable state and destination.
2. Cancel only the previous transition owned by this component/property.
3. Set visibility and input behavior deliberately before motion begins.
4. Start parallel tweens together.
5. Advance sequential stages only after the expected Completed state.
6. Commit the final stable state.
7. Disconnect listeners and discard completed tween references.
8. On destroy/unmount, cancel active work and disconnect all connections.

Use a generation counter or equivalent token to ignore stale callbacks after a newer transition supersedes an older one. Do not let an old completion callback re-enable a modal that has since been closed.

## Sequence patterns

- Parallel: position + opacity + scale in one tween or coordinated tweens on distinct properties.
- Sequential: entrance completes, then a supporting highlight plays.
- Stagger: repeated children start with small, intentional offsets; cap the number of concurrent effects.
- Loop: only for meaningful ambient state; provide explicit stop and cleanup.
- Interruptible: new intent replaces the old target; never queue obsolete UI states indefinitely.

## Input and visibility

On modal close, decide whether input is disabled at transition start or completion; prevent invisible controls from receiving input. On modal open, avoid accepting input before the panel is in an appropriate interactive state. Use Modal/Active/Selectable and ZIndex intentionally; motion does not replace focus management. For gamepad and keyboard, preserve selection/focus when a page or modal changes. For touch, avoid hover-only feedback and ensure animation does not delay the action.

## Client/server boundary

UI transitions should normally run locally for responsiveness. The server owns purchases, rewards, progression, item grants and other authoritative state. Start a reward animation from a confirmed result, not from an untrusted client claim. The animation finishing must not grant or confirm the reward.
