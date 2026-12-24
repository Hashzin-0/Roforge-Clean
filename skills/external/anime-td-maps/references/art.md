# Painted village construction notes

## Read the reference in layers

Identify the route color, skyline, one landmark and two supporting shapes. Keep the middle ground quieter than the landmark. Give the road the longest uninterrupted light shape in the frame. Compare an aerial crop with a player-height view before spending geometry on props.

| Setting | Main silhouette | Edge treatment | Detail rhythm |
| --- | --- | --- | --- |
| Forest village | Stepped round keep with a red roof | Warm sandstone, thin turf rims and a waterfall | Varied blue, red and teal roofs, clustered trees, sparse pink accents |
| Walled court | White keep with repeated red eaves | Continuous plaster walls, gold coping, pale distant ridges | Cool stone joints, hanging lanterns, cloth signs and empty courtyards |
| Alien coast | White domes and dark inset round windows | Blue grass, rose cliffs and turquoise shallows | Vary ribs, cap colors and entry collars. Leave the sea mouth open |

## Make the architecture sit on the ground

Build a shared foundation, a recessed shadow line and plaster above it. For round houses, align the doorway to the nearest point on the sampled lane. Extend the jambs inside the curved shell and seat the threshold on the ground. For true recesses cut the aperture and add side reveals. The starter uses surface-mounted frames. Vary height, roof pitch, window rhythm and trim while keeping one family of proportions. Run roof ribs down every slope with the same spacing. Use a dark under-eave strip and a narrow warm rim to catch sunlight.

## Build the land in three scales

Use a continuous enclosure behind overlapping irregular masses. The starter uses 8 to 11 sides per outcrop, a wider foot, an offset middle ring, and a stepped grass lip. Vary plateau width independently of height. Leave a low saddle behind the main roof. Use a separate closed collision proxy if escape prevention is required.

In object space mix vertically stretched noise with gentler horizontal strata. Start with coordinate multipliers (1,1,0.17) and (0.28,0.28,1), weighted 62% and 38%. Add low-amplitude grain. Use close color stops around the middle values for broken brush edges. Keep broad areas calm. Use a matte diffuse response with a small emission contribution to retain painted shadows. Adjust noise frequency after applying transforms.

For moss, choose a minority of inward-facing ledge edges. Place overlapping flattened crowns across each edge. Offset the lower pair outward and downward and taper the last tuft. Vary lengths within a patch and leave several shelves bare. Use deep jade beneath, mid-green on sides and yellow-green on upward planes. Keep the texture mask close to the lip. Check actual contact shadows in a close render.

## Water and crossings

Reserve the channel before scattering assets. Construct a single strip following an upstream pool, a curved crest, a falling sheet and a widening plunge. Carry the same cumulative distance coordinate across each join. Animate elongated noise along this coordinate. Check direction by tracking a bright streak between two frames. Thin white ribbons break the crest and irregular foam hides the landing seam. Darken wet stone closest to the water. Blend pale mint at the bank through turquoise into deeper cyan offshore. Use continuous depth masks to avoid hard circles around islands.

At each crossing, replace the road surface under the deck, keep the waypoint heights aligned with the walkable surface, and keep rail posts outside the clearance envelope. Check the lane from both directions.

## Foliage, light and performance

Build trees with leaning trunks, forked branches and overlapping crowns. Shade the lower lobes cool and keep highlights on the upper edge. Spend leaf geometry on the silhouette. Anchor wind at the roots and increase displacement quadratically toward the crown. Offset phases per tree. For a treeless setting use banners, wind chimes or a few hanging fabric panels instead.

Use a warm angled sun with cool sky fill. Check contact at house foundations, beneath eaves and where rocks meet the ground. For extra ambient occlusion blend a short-radius occlusion factor gently into diffuse color. Preserve bright plaster. Apply subtle bloom only to bright accents after exposure is set.

For matched previews copy camera transform, lens, sensor fit, aspect ratio and framing from the source scene. The starter uses a 33 mm camera at (28,-72,68) aimed at (0,2,2) before world scaling. Add an orthographic plan fitted to all waypoints for full route review.

Reduce distant roof bands, unseen undersides and inner canopy detail first. Merge static objects by district and material to reduce object overhead. Merging alone does not reduce triangles. Verify texture portability, transparent overdraw, draw calls and frame time on target hardware.
