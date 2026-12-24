# Viewer architecture and domain boundaries

## Presentation scene, not gameplay state

A 3D viewer is a client-side presentation surface. It receives a stable preview key and sanitized display metadata from a trusted game system, resolves that key through an approved catalog and renders a local display clone.

The viewer must not decide item ownership, rarity, level, price, unlock state, collection progress, egg outcomes, grants, equipment or purchases. It must not use a client-supplied asset ID, arbitrary Instance path or ModuleScript as an asset resolver. It must not move the actual Workspace model into the UI scene. A preview animation is never proof of a server-side action.

Game Inventory Architect owns collection and inventory state. The viewer owns how an authorized selected model is rendered.

## Minimal module boundaries

- PreviewCatalog: allowlisted mapping from stable key to approved display model and optional animation IDs.
- PreviewFactory: clones the selected model, removes or disables non-presentation behavior and builds the viewport scene.
- CameraRig: bounds-based fit, orbit, zoom and reset for the ViewportFrame camera.
- PreviewAnimator: compatible AnimationController/Animator setup, track cache and state changes.
- ViewerController: selected model lifecycle, input, loading/error state and cleanup.
- UI: controls, labels, selection and focus; it does not own model or camera math.

Do not split these into separate modules if the project is small and the boundaries add no value. Keep ownership explicit.

## Trust and cloning

Prefer authored display models in ReplicatedStorage or another intentionally replicated catalog. If a server sends a preview key, validate it against a local allowlist. The client may select among authorized keys but may not provide an arbitrary path or executable asset.

Clone only the preview model. Inspect descendants for Scripts, LocalScripts, ModuleScripts, ProximityPrompts, ClickDetectors, sounds, particle emitters, constraints and unnecessary parts. A viewport clone should not run gameplay code or retain interactions that belong in Workspace.

For player avatars, use a deliberately generated display rig/description workflow rather than cloning a live character with unknown scripts and transient state. Do not change Archivable on the live character without restoring it.

## Handoff contract

The approved preview key is the only asset-resolution input exposed to the UI. An inventory/collection UI may provide previewKey, displayName and authorized variant labels, requested presentation state such as idle/inspect, and an optional safe framing profile key.

The viewer returns local presentation events only, such as PreviewReady, PreviewFailed, SelectionChanged or Closed. These events do not mutate the inventory domain.
