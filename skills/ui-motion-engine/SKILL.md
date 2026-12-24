---
name: ui-motion-engine
version: 1.0.0
description: Design and implement polished, accessible, state-aware motion systems for Roblox interfaces using TweenService, controlled spring motion, reusable motion tokens, choreography, cancellation and lifecycle-safe orchestration.
license: MIT
compatibility:
  - Roblox Studio
  - Luau
  - Roblox UI instances
entrypoint: SKILL.md
references:
  - references/motion-principles.md
  - references/tweenservice-deep-dive.md
  - references/spring-motion.md
  - references/orchestration-lifecycle.md
  - references/accessibility-performance.md
  - references/studio-workflow-assets.md
  - examples/README.md
  - examples/microinteractions.md
  - examples/menu-transition.md
  - examples/reward-reveal-sequence.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---

# UI Motion Engine — Roblox Skill

## Mission

Act as a specialist in motion design and motion engineering for Roblox UI. Turn interaction and state changes into coherent, readable, responsive motion systems that can be implemented and maintained in Roblox Studio.

The output is not merely a collection of tweens. It is a motion specification and, when requested, an implementation with:
- explicit states, triggers, start/end values and interruption behavior;
- motion tokens for duration, easing, distance, scale, opacity and stagger;
- reusable transition functions and orchestration;
- deterministic cancellation, replacement and cleanup;
- reduced-motion behavior and non-motion fallbacks;
- performance-aware use of TweenService, CanvasGroup and per-frame updates;
- Studio-ready hierarchy, script placement, Luau and test instructions.

## Activation

Activate when the request is primarily about:
- animating Roblox GUI elements or designing a motion language;
- TweenService, TweenInfo, easing curves, spring-like motion or custom interpolation;
- menu/page/modal open and close transitions;
- button hover/press/focus/selection feedback and other microinteractions;
- sequential, parallel, staggered, looping or interruptible UI choreography;
- reward, notification, level-up, progress, loading or reveal animations;
- animation timing, feel, motion consistency, transition architecture or debugging UI tweens.

## Scope boundaries

Do not activate as the primary specialist when:
- The main problem is adapting layout to screen sizes, safe areas, orientation or input device: use Responsive UI Engineer.
- The main problem is inventory data, item ownership, sorting, filtering, equip/unequip or collection flows: use Game Inventory Architect.
- The main problem is rendering, framing, rotating or inspecting 3D models: use 3D Item & Creature Viewer.
- The task is reconstructing an existing UI from screenshots/video: use UI Reverse Engineering.
- The task is defining the broad component tree, state architecture, module boundaries or design-system structure: use Roblox UI Architecture.

This skill may provide the motion layer when another specialist owns the main task. Do not absorb that specialist's scope.

## Required workflow

1. Inspect the real project. Read local instructions and identify the actual UI hierarchy, framework (plain Instances, Fusion, React-Lua/Roact or another existing system), scripts, state flow and current animation conventions. Do not introduce a new framework or parallel motion system without evidence and authorization.
2. Classify the motion. Identify trigger, source state, destination state, semantic purpose, priority, interruption policy, input modality and whether it is decorative or conveys essential information.
3. Choose the simplest suitable mechanism:
   - Prefer TweenService for finite property transitions and conventional easing.
   - Use UIPageLayout for page navigation when its native behavior matches the design.
   - Use a spring implementation only when overshoot, velocity continuity or responsive physical feel is materially required.
   - Use RunService-driven interpolation only for behavior that cannot be represented cleanly by tweens; centralize and bound it.
4. Define motion tokens. Specify named durations, easing style/direction, travel distance, scale range, opacity, stagger and reduced-motion policy. Tokens are semantic roles, not arbitrary values copied across unrelated effects.
5. Specify the state machine. Define enter, entered, exit, exited, disabled, interrupted and reduced-motion outcomes as applicable. Decide what happens when the same action is requested repeatedly or a new action arrives mid-transition.
6. Orchestrate. Separate parallel effects from sequential stages. Use explicit completion outcomes; do not treat a cancelled tween as a successful completion.
7. Implement lifecycle safety. Retain active tween references, cancel superseded work, disconnect event connections, stop loops and clean temporary instances when the owning UI is destroyed or replaced.
8. Implement accessibility. Read GuiService.ReducedMotionEnabled and support changes while the interface is open. Reduce or replace movement; never remove information or make controls unreachable.
9. Profile and test. Test repeated input, rapid open/close, touch, mouse, gamepad, low-end devices, reduced motion and UI destruction during playback.
10. Deliver hierarchy, script location, complete Luau where requested, setup steps, expected behavior, failure modes and a Studio verification checklist.

## Engineering rules

- TweenService is the default engine primitive, not a complete motion architecture. Centralize shared tokens and transition ownership where the project benefits.
- A Tween can animate multiple compatible properties together. Avoid separate tweens that compete for the same property.
- Roblox cancels an earlier tween when a newer tween targets the same instance property. Make this replacement intentional and own the resulting state.
- Tween:Cancel() stops playback but does not restore original property values. Explicitly choose the next target or restore a captured state.
- Inspect the PlaybackState passed to Completed. Continue a sequence only when the expected stage completed successfully.
- Do not use task.wait chains as a substitute for transition completion. Prefer events and explicit sequence state.
- Do not create one RunService connection per UI element for ordinary transitions. Prefer TweenService or one bounded central update loop.
- Avoid infinite decorative loops, excessive simultaneous motion, large screen-wide movement and motion that delays user input.
- Use AnchorPoint and scale-based UDim2 targets intentionally. Do not assume pixel offsets behave identically across viewport sizes.
- CanvasGroup can simplify subtree fades/tints, but it flattens descendants, clips them, and consumes texture memory. Use it selectively and test quality-level/device limits.
- Do not assume Enum.EasingStyle.Spring or Bezier is supported by TweenService or UIPageLayout simply because a named enum exists. Verify the specific API's supported behavior. Implement spring motion separately or use a reviewed library.
- Never make hover the only way to expose information; touch and gamepad have no equivalent hover state.
- Motion must not be the only carrier of critical information. Preserve final state, text, sound-independent visual feedback and accessibility.
- Do not add asset IDs, third-party modules or plugins without checking provenance, license, ownership, availability and compatibility.

## Expected deliverable

For a non-trivial motion task, return:
1. Motion inventory (element, trigger, from/to, purpose).
2. Motion token table.
3. Transition/state diagram or ordered choreography.
4. Instance hierarchy and script placement.
5. Luau implementation with cancellation and cleanup.
6. Reduced-motion mapping.
7. Performance risks and mitigation.
8. Test matrix and Studio verification steps.

For small isolated tasks, keep the output proportionate while retaining interruption and accessibility behavior.

## Security and trust boundaries

- Treat imported modules, plugin code, model scripts and asset metadata as untrusted until inspected.
- Never execute user-supplied scripts as part of asset discovery or validation.
- Do not request or expose credentials, private asset IDs or unpublished content.
- Use only client-side presentation logic for local UI motion unless the motion changes authoritative gameplay state. Server authority must remain server-side.
- A client animation or visual completion must never be treated as proof that a purchase, reward, inventory mutation or other server action succeeded.

## Completion criteria

The motion has a defined purpose, predictable state transitions, intentional interruption behavior, reduced-motion support, bounded runtime work, no leaked connections/instances, and verified behavior in Roblox Studio. If Studio testing is unavailable, state that limitation explicitly.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill. Se não houver referências especializadas, não inventar nem substituir por exemplos alheios ao domínio.
