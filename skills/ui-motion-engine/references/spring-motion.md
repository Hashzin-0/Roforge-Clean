# Spring-like motion: when and how

## When a spring is justified

Use spring motion when the visual response benefits from velocity continuity, responsive settling or a controlled overshoot that changes naturally with the distance to the target. Examples include a draggable panel returning to a resting position, a selected card following a pointer/touch target, a small elastic response on a collectible card, or a modal settling after a large displacement.

Do not use spring motion as a fashionable default for every transition. Simple fades, page changes and deterministic entrance/exit transitions are often better served by TweenService.

## API support warning

Do not assume Enum.EasingStyle.Spring or Enum.EasingStyle.Bezier is supported by TweenService or UIPageLayout. Roblox's UIPageLayout reference explicitly states that assigning Spring or Bezier to EasingStyle emits a warning and leaves the property unchanged. Verify the exact API and Studio version before relying on an enum value.

## Implementation choices

1. Prefer TweenService when a fixed duration and conventional easing curve satisfy the design.
2. For a true spring, use a reviewed spring module or a small, documented integrator.
3. If implementing an integrator, define stiffness, damping, mass, velocity, target, delta-time handling, overshoot policy and settling threshold.
4. Use one central update loop for multiple spring values; avoid one RenderStepped/Heartbeat connection per UI object.
5. Clamp or otherwise constrain values when the UI must not cross bounds.
6. Stop updating when the spring settles or the owning UI is destroyed.
7. Profile under low frame rates and large target changes.

## Numerical stability

A naive explicit Euler update can become unstable at low frame rates or high stiffness. Prefer a numerically stable/analytical damped-spring formulation, or clamp/step the delta time carefully. Never hide instability by applying arbitrary per-frame multipliers. Keep calculations in a pure module where possible so the math can be tested outside Studio.

## Third-party modules

SpringService surfaced in a Roblox DevForum community-resource search (May 2026) as a UI spring solution. Treat it as a candidate for evaluation, not a default dependency: inspect its current source, license, API, maintenance, performance and compatibility before adoption. The forum listing alone does not establish a license.

Fusion and other reactive UI frameworks may expose spring/animation primitives, but they are not required for plain Instance-based projects. Match the framework already used by the target project. Never migrate a project to Fusion/React-Lua solely to obtain animation helpers.
