---
name: interactive-ui-behavior
version: 1.0.0
description: Engineer reliable Roblox UI interactions with explicit input semantics, state transitions, focus, gestures, feedback, concurrency and cleanup.
license: MIT
compatibility:
  - Roblox Studio
  - Luau with --!strict
  - GuiObject, GuiButton, UIDragDetector, GuiService
  - Input Action System where supported by the target experience
tags: [roblox, ui, interaction, input, state-machine, button, focus, gamepad, touch, drag, gesture, accessibility]
entrypoint: SKILL.md
references:
  - references/button-states-and-activation.md
  - references/input-routing-and-contexts.md
  - references/focus-selection-and-navigation.md
  - references/drag-gesture-and-drop.md
  - references/async-feedback-and-optimistic-ui.md
  - references/lifecycle-concurrency-and-safety.md
  - references/testing-and-accessibility.md
  - references/libraries-and-inspiration.md
  - examples/stateful-action-button.md
  - examples/draggable-slider.md
  - examples/contextual-menu-and-focus.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---
# Interactive UI Behavior

## Purpose
Design and implement the functional behavior of Roblox UI controls and interaction flows. This Skill owns the interaction contract between player input, UI state, feedback and the action requested by the player.

It covers activation semantics, hover/press/focus/selection, toggles, repeat/hold/secondary activation, drag gestures, sliders, selection and focus transitions, contextual input, pending/error/disabled behavior, concurrency, cancellation and cleanup. It produces explicit state models, event contracts, Studio hierarchies, Luau implementation guidance and verification plans.

It does not own visual language, responsive composition, animation choreography, domain-specific commerce/inventory/quest rules, broad UI architecture or world-space interaction design.

## Activation
Activate when the request is mainly about:
- making Roblox UI controls actually work, including buttons, toggles, tabs, dropdowns, sliders, switches, selectors and interactive cards;
- defining click/tap/activate, hold, long-press, double-activation, secondary activation, drag, release, cancel or repeat semantics;
- building reliable mouse, touch, keyboard and gamepad interaction behavior;
- handling focus, selection, navigation, input conflicts, contextual controls or modal input blocking;
- designing UI state machines, event contracts, debouncing, busy states, duplicate-request prevention or interaction feedback;
- fixing controls that fire twice, lose input on release, remain stuck pressed, accept input while disabled, or leak connections;
- implementing draggable UI, sliders, reorder interactions or drop-zone behavior with correct cancellation and ownership.

## Specialist boundaries
- **UI Motion Engine** owns animation timing, easing, spring systems and choreography. This Skill emits semantic state changes and visual-state requests; it does not invent a competing motion engine.
- **Responsive UI Engineer** owns layout adaptation, safe areas and device-specific composition. This Skill defines equivalent action semantics and input routes; it does not decide responsive layout.
- **Roblox UI Architecture** owns module boundaries, app-wide navigation architecture, bootstrap and feature ownership. This Skill defines local interaction contracts and control behavior.
- **Game Inventory Architect** owns item ownership, inventory operations, equipment, trade and persistence. This Skill handles generic selection/drag affordances only; inventory mutation and item legality remain with that specialist.
- **Game Shop & Economy UI** owns shop domain flows, pricing, purchase confirmation and transaction UX. This Skill may provide reusable button, pending and confirmation behavior but never owns purchase authorization or transaction outcomes.
- **Quest & Dialogue Systems** owns quest state, dialogue graphs and narrative progression. This Skill provides generic choice/selection interaction only.
- **Gacha & Reward Systems** owns reward eligibility, reveal rules and grant outcomes. This Skill does not treat a reveal animation or local activation as proof of a reward.
- **3D Interactive UI** owns SurfaceGui/BillboardGui world-space interaction, physical stations, spatial camera and character control.
For cross-domain tasks, keep the interaction layer generic and hand domain decisions to the owning specialist.

## Non-negotiable principles
1. **Inspect before wiring.** Read the actual GuiObject hierarchy, LocalScripts/ModuleScripts, input framework, existing state source, remotes and lifecycle. Do not assume the project uses a particular framework.
2. **Use native semantics first.** Use GuiButton.Activated for ordinary cross-input button activation. Use SecondaryActivated for the documented secondary activation path. Prefer UIDragDetector for ordinary 2D drag behavior where its built-in semantics fit.
3. **Do not conflate pointer events with activation.** MouseEnter/Leave are not touch equivalents; MouseButton1Click is not a universal activation event; a press is not a completed action.
4. **Model state explicitly.** Separate control availability, pointer/focus presentation, gesture progress and asynchronous action status. Avoid contradictory booleans without defined precedence.
5. **One activation, one intent.** Define repeat, click-count, debounce and re-entry policy. A debounce alone does not make a server operation idempotent.
6. **Cancellation is a first-class outcome.** Handle pointer leaving, input cancellation, focus loss, UI destruction, context deactivation, respawn and late async responses.
7. **Preserve equivalent action semantics.** Mouse, touch, keyboard and gamepad must reach the same logical action when supported, even if their affordances differ.
8. **Focus is not hover.** Gamepad/keyboard focus and touch interaction need explicit visual/functional handling. Never make hover the only way to reveal a critical action.
9. **Separate presentation from authority.** The client may express intent and show pending feedback. Server-owned actions must be validated and confirmed by the server.
10. **Keep feedback truthful.** Pending is not success; local animation completion is not server confirmation; failed or cancelled actions must not leave a success state.
11. **Own every connection and task.** Each interaction controller must disconnect signals, cancel timers/tasks and restore temporary input bindings when destroyed or deactivated.
12. **Avoid unnecessary global input hooks.** Prefer GuiButton, UIDragDetector and Input Action System bindings for their intended jobs. Use UserInputService or ContextActionService only for behavior that genuinely spans controls or contexts.
13. **Do not compete with native controls.** Avoid layering manual pointer tracking over UIDragDetector or native button activation unless the requirement cannot be met natively.
14. **Verify in Studio.** Browser preview and static code inspection cannot validate actual Roblox input routing, focus, hit-testing, device behavior or engine event ordering.

## Required workflow
### A. Discovery
- Classify the control and player intent.
- Inventory input modalities and the current focus/navigation model.
- Inspect GuiButton, GuiObject, Interactable, Selectable, InputSink, GuiService.SelectedObject, UIDragDetector and InputAction usage.
- Identify whether behavior is local presentation, a client request or a server-authoritative mutation.
- Mark confirmed behavior, assumptions and missing evidence.

### B. Interaction contract
For every control, define semantic action and stable ID; accepted inputs and activation condition; enabled/disabled/busy/selected/invalid conditions; typed event payload; repeat/double-activation/re-entry policy; cancellation; pending/success/error feedback; focus entry/movement/restoration; state owner and teardown responsibility.

### C. State model
- Define legal states and transitions before implementation.
- Separate availability, pointer/focus presentation, gesture progress and request status.
- Define precedence for hidden, disabled, busy and modal-blocked controls.
- Ensure every transient state has a terminal transition, including cancel and destroy.

### D. Input implementation
- Use Activated for standard GuiButton activation across mouse, touch and selected gamepad controls.
- Use InputAction/InputContext/InputBinding for named cross-platform actions and contextual bindings when they fit the project.
- Use GuiService and GuiObject selection properties for native directional UI navigation.
- Use UIDragDetector for common 2D drag, slider and rotation behavior; add custom logic only for constraints, snapping or drop resolution that native properties do not provide.
- Use raw UserInputService input only for global gestures or multi-object interactions that cannot be expressed through native controls.
- Use ContextActionService only for legacy or targeted compatibility behavior; prefer Input Action System for new cross-platform action maps.

### E. Feedback and async actions
- Update the view from state, not scattered property mutations.
- Apply the duplicate/re-entry policy before yielding or invoking a remote.
- Use request tokens/cancellation guards so stale responses cannot overwrite newer state.
- Restore controls on failure and expose recoverable errors.
- Let authoritative server responses determine success for purchases, rewards, equipment, trades and other protected mutations.

### F. Lifecycle and verification
- Give each controller a Destroy/Disconnect path.
- Test repeated open/close, rapid activation, pointer cancellation, focus loss, context changes, respawn and destruction during pending work.
- Test supported input modes in Studio and record what was actually tested.
- Deliver Explorer hierarchy, script placement, Luau when requested, state diagrams, contracts, failure modes and acceptance checklist.

## Design rules
- Prefer GuiButton.Activated for button intent; avoid MouseButton1Click as the sole activation route in cross-platform UI.
- Activated supplies InputObject and clickCount. The first clickCount is zero; use click-count behavior only when the product explicitly defines double-activation.
- SecondaryActivated supports documented secondary paths, including touch long press; do not build a timer if the native event matches the intended semantics.
- GuiObject.InputBegan/InputChanged/InputEnded are lower-level signals, not a complete gesture state machine.
- MouseEnter/MouseLeave are pointer-only affordances. Provide focus and touch equivalents.
- Interactable controls whether a GuiObject can be interacted with; Selectable controls gamepad selection. They are not interchangeable.
- Disabled, hidden, covered, modal-blocked and busy are distinct conditions. Choose the correct native property and state policy.
- For sliders, define range, step, quantization, clamp, keyboard/gamepad adjustment and commit-vs-live-update semantics.
- For drag/drop, distinguish source drag, candidate target, valid target, drop commit and cancellation. UIDragDetector handles drag manipulation, not domain authorization or automatic item transfer.
- Do not use task.wait as an input timing engine when signals or a cancellable task model are more appropriate.
- Do not create one global RenderStepped/Heartbeat connection per control.
- Do not rely on client debounce, button visibility or local ownership checks for server security.
- Avoid duplicate listeners when a screen is reopened or rebound to a replacement PlayerGui.
- Preserve original state when a request fails; do not leave controls stuck in loading or pressed state.
- Respect GuiService.ReducedMotionEnabled through the motion specialist; this Skill defines semantic state and non-animated fallbacks, not animation curves.

## Roforge-specific constraints
- Roforge's schema and registry are partial. Confirm that the editor can represent GuiButton, UIDragDetector, InputAction-related instances and their properties before claiming they are supported by the visual editor.
- Do not silently extend the persisted UI document schema to encode runtime callbacks, scripts, event connections or arbitrary Luau.
- The browser preview does not emulate Roblox hit-testing, focus navigation, input routing, UIDragDetector, InputAction or runtime event ordering.
- Exported Luau is a draft until reviewed and tested in Roblox Studio.
- Never execute uploaded/user-provided Luau, Skill scripts or model scripts during discovery, validation or evaluation.

## Progressive disclosure
- [Button states and activation](references/button-states-and-activation.md)
- [Input routing and contexts](references/input-routing-and-contexts.md)
- [Focus, selection and navigation](references/focus-selection-and-navigation.md)
- [Drag, gestures and drop semantics](references/drag-gesture-and-drop.md)
- [Async feedback and optimistic UI](references/async-feedback-and-optimistic-ui.md)
- [Lifecycle, concurrency and safety](references/lifecycle-concurrency-and-safety.md)
- [Testing and accessibility](references/testing-and-accessibility.md)
- [Libraries and inspiration](references/libraries-and-inspiration.md)
- [Examples](examples/stateful-action-button.md)
- [Checklist](checklist.md), [Sources](SOURCES.md), [Evals](evals/README.md)

## Acceptance criteria
- [ ] Each control has a documented semantic action and activation contract.
- [ ] Input sources and platform equivalents are explicit.
- [ ] State dimensions and legal transitions are defined.
- [ ] Duplicate activation, repeat and re-entry policies are explicit.
- [ ] Disabled, busy, hidden, selected and modal-blocked behavior is unambiguous.
- [ ] Cancellation and teardown cannot leave stuck state.
- [ ] Gamepad focus and touch behavior are not inferred from mouse hover.
- [ ] Drag and slider behavior define range, constraints, cancellation and commit semantics.
- [ ] Async feedback reflects authoritative outcomes.
- [ ] Server validates protected mutations independently of the UI.
- [ ] Connections, bindings and tasks have owners and cleanup.
- [ ] Studio tests and unverified engine behavior are reported accurately.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill.
