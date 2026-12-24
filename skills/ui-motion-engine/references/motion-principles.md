# Motion principles for game UI

## Motion communicates a state change

Every animation should answer at least one question: what changed, where should attention go, what can the player do now, or what is the relationship between two interface states? If it answers none, remove it or make it exceptionally subtle.

## Build a semantic motion language

| Role | Typical behavior | Design intent |
|---|---|---|
| Immediate feedback | short scale/tint/position response | confirm input without delaying it |
| State transition | fade/slide/size between stable states | communicate open, close, select or switch |
| Attention cue | brief pulse or emphasis | direct attention to a meaningful change |
| Progress | smooth numeric/visual interpolation | make incremental change legible |
| Reward/reveal | staged anticipation, reveal and settle | create hierarchy around an earned event |
| Ambient | very low-amplitude, optional loop | add life without competing with interaction |

Durations are project tokens, not universal prescriptions. Tune them in context, then reuse the semantic token. Avoid arbitrary delays added solely to make an interface feel animated.

## Choreography

A coherent sequence has:
1. Trigger — user action or confirmed game-state event.
2. Preparation — optional anticipation that makes the action readable.
3. Primary movement — the main state transition.
4. Secondary response — supporting text, icon, glow or sound.
5. Settle — return to a stable, usable state.

Not every interaction needs all five stages. Microinteractions should be nearly immediate. High-value reward reveals can justify a longer sequence, but the player must retain a clear exit/skip path where appropriate.

## Principles adapted from character animation

Use anticipation, follow-through, overlap, staging and timing selectively:
- Anticipation prepares the eye for a major movement; do not add it to every button.
- Follow-through can make a panel settle naturally; keep overshoot controlled.
- Overlap allows icon, label and container to move with slight offsets, creating hierarchy.
- Staging ensures the main event remains visually dominant.
- Timing and spacing determine perceived weight more than decorative effects.

These are design heuristics, not a requirement to imitate a specific film, game or proprietary animation.

## Direction and spatial meaning

Use movement that explains the relationship between states: a menu entering from its navigation origin, a tooltip appearing near its target, a modal emerging from the control that opened it, a toast entering from a consistent screen edge, or a selected item moving toward its detail region.

Avoid arbitrary direction changes between screens. For interfaces that can be opened from several controls, define a stable origin policy rather than relying on stale pointer coordinates.

## Motion hierarchy

One primary motion should dominate a moment. Secondary movement should support it, not compete. Do not animate every label, border, background, icon and card independently when one container transition communicates the change.

## Reference inspiration

Study Roblox Creator Hub's UI animation examples for actual engine behavior, Material motion principles for spatial continuity and hierarchy, game reward/collection/shop interfaces for anticipation/reveal/settle patterns, and the project's own visual language. Anime Panels and Anime UI Systems remain separate specialists and may provide visual direction while this skill owns motion.

Do not copy proprietary UI assets, exact animation sequences or branded transitions. Extract general principles and create original timing and choreography.
