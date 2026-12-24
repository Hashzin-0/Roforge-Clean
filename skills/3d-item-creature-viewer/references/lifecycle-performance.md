# Lifecycle, loading and performance

## Lifecycle states

Model the viewer with explicit states:
- Closed: no active model, WorldModel, tracks, input or render binding.
- Loading: selected approved key is resolved and model assets are being prepared.
- Ready: model, camera and optional animation are active.
- Failed: model/animation/permission load failed; show a fallback and allow retry.
- Closing: stop tracks, disconnect bindings and destroy transient instances.

Use a generation token or equivalent cancellation check so a slow preload for an old selection cannot replace a newer selection.

## Lazy creation and cleanup

- Create the animated WorldModel only when the selected preview becomes visible.
- Destroy it when the viewer closes, the selected item changes or the screen is removed.
- Do not rely on setting Visible=false or ScreenGui.Enabled=false to suspend WorldModel cost.
- Static previews should avoid unnecessary WorldModels.
- Reuse stable UI and camera objects where safe, but do not retain inactive WorldModels.
- Stop AnimationTracks before destroying their rig.
- Disconnect UserInputService, GuiObject and RunService connections.
- Unbind named BindToRenderStep callbacks.
- Destroy temporary Camera, Animation and cloned Model instances.
- Clear tables and references to avoid retaining large model trees.

## Preloading

Use ContentProvider:PreloadAsync for a small set of essential assets when a loading gate is needed. Preload only the selected model's critical dependencies or a small upcoming selection set. Do not preload the entire Workspace or every creature in a large collection. SurfaceAppearance and MaterialVariant are not fully covered by PreloadAsync; their texture content may still stream at runtime.

Handle AssetFetchFailed and report an actionable fallback. Preloading is not a guarantee that all viewport rendering is ready in the same frame.

## Collection grids

A large inventory grid should not instantiate and animate a WorldModel for every cell.

Preferred hierarchy:
1. Static ImageLabel thumbnails for most collection cards.
2. Optionally a small number of static ViewportFrames for a few visible cards if profiling supports it.
3. One detailed animated viewer for the selected item/creature.
4. Destroy the animated WorldModel when selection changes or the detail panel closes.

If the product explicitly requires live 3D thumbnails in many cells, profile the target device and test scrolling, selection churn, memory and frame time before adopting that architecture.

## Render loop budget

- No RunService connection per card.
- No per-frame full GetDescendants scans.
- No repeated cloning of large rigs on every frame or input event.
- Do not recompute bounds unless model or viewport geometry changes.
- Prefer event-driven input and one managed update loop only for active continuous camera control.
- Measure frame time and memory on low-end mobile, not only desktop Studio.
