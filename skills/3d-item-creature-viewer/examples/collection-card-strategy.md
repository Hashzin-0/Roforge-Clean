# Example: scalable collection grid

## Goal

Show a large creature/item collection without creating hundreds of animated viewport scenes.

## Recommended composition

- Each card uses a static thumbnail ImageLabel by default.
- Card labels and badges come from the sanitized collection view model.
- Selecting a card opens one detail panel with one active ViewportFrame.
- The detail panel creates one WorldModel only if the selected rig needs animation.
- Closing the detail panel destroys the WorldModel and stops its tracks.

## Data boundary

The collection domain provides stable creature/item IDs and an authorized previewKey. The card UI does not infer rarity, species outcome, ownership or stats from the rendered model.

## Performance fallback

If static thumbnails are unavailable, profile a limited number of visible static ViewportFrames on target devices. Do not assume that disabling or clipping an off-screen ViewportFrame suspends a WorldModel. For large grids, use image thumbnails and one selected 3D viewer.
