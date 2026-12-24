---
name: anime-td-maps
description: Build or revise stylized anime tower defense environments in Blender. Use for playable-scale village layouts, winding enemy paths, painterly procedural shaders, grass-capped cliffs, foliage, water, optimization and matched map previews.
---

# Anime tower defense maps

Start with the route, player scale and one unmistakable destination. Use the requested references to decide the silhouettes, color hierarchy and density. Preserve project-specific constraints during revisions. Save a new version and keep previously approved areas unchanged.

## New scenes

For a new village, copy [the standalone generator](scripts/village.py) into the project work area and customize that copy. Run it in a fresh Blender process. It resets the factory scene and requires a destination directory that does not yet exist. Tested with Blender 5.1 and its bundled Python. Replace blender with the local executable path if needed.

```sh
blender --background --factory-startup --python-exit-code 1 --python village.py -- build-01 143
```

The optional integer seed controls variation. The script produces village.blend, route.json, aerial.png and street.png. The baseline is a grassy village with round houses, wind, cliffs and a winding road. It is an editable starting point. For another biome, change the generator before rendering. See [art direction and construction](references/art.md) for waterfall, architecture, vegetation, lighting and optimization recipes.

- Edit P for the lane and adjust the goal, house lots and cameras together. Keep straight segments long enough for the corner radius. The path, borders, chevrons and route samples share one centerline. Recompute all four after edits.
- Coordinates are Z up. The script multiplies layout units by 5.5 once. The default 4.76-unit road becomes 26.18 studs wide. The JSON already uses world units. Adapt scale and axis conventions at export.
- Use dist() and lot radii for placement. Include roof eaves and root spread. Reserve open ground on both sides of bends. Keep entrances and intersections visible at gameplay zoom.
- The helper flush() emits one mesh per group and returns the last. Flush separately before transforming a new landmark. Keep animated meshes separate from static batches.

## Existing scenes

Open the user's scene in a separate background process and inspect collections, scale, materials, routes, animation and active cameras. Skip the starter generator for in-place edits. Save a versioned copy. For a screenshot correction, match its camera first and isolate the affected geometry. Compare the same frame and lighting afterward.

## Acceptance pass

1. Inspect actual renders at aerial and player heights. Trace the lane at thumbnail size. Check roof joins, door contact, silhouettes, repeated placements, floating props and seams at transitions. Repair visible issues and render again.
2. The starter probes three tracks at 0.35 layout-unit intervals. It checks for a road or arrow below and 5.2 studs of headroom above. Add bridge decks to the allowed surfaces when applicable. Probe the final waypoint separately when designing gates. Test collision and navigation in the destination engine before claiming playability.
3. Count evaluated mesh triangles including hidden meshes. Count instances separately if introduced. Treat 250k as an example budget for this style. Honor the requested target. Inspect wind at frames 1, 49, 97 and 193. Frame 193 repeats frame 1, so render 1 through 192.
4. Deliver the editable scene, route and requested previews. Explain what was tested. Procedural shaders, shape keys and collision settings need an engine-specific conversion pass. Keep image-free workflows procedural or use mesh colors when supported.
