# Rigs, animation and viewport appearance

## Rig classification

Inspect each preview asset before choosing animation code:
- Humanoid rig with Humanoid and Animator;
- non-Humanoid rig with AnimationController and Animator;
- Motor6D joints;
- skinned MeshPart with Bone hierarchy;
- static MeshPart/Model with no joints;
- custom constraints or procedural joints.

Do not infer rig compatibility from the model name or a thumbnail. Confirm the actual descendants and animation clip targets.

## Animation setup

For a non-Humanoid rig, Roblox documents AnimationController with a child Animator. Use Animator:LoadAnimation; AnimationController:LoadAnimation is deprecated. For a Humanoid rig, use its existing Animator. Do not create multiple Animators for the same rig.

Load the Animation asset only after the rig has been parented to the active preview scene. Reuse AnimationTracks where appropriate; calling LoadAnimation creates a new track and should not be used as a lookup mechanism. Stop tracks and destroy temporary Animation instances when the preview ends.

Animation permissions matter. An animation ID may be private, owned by another creator/group or unavailable to the experience. Confirm asset ownership/permissions and test playback in the published experience. Do not promise that an imported FBX/GLB animation is ready to play merely because Studio displays keyframes.

## Rig compatibility matrix

| Rig type | Preview approach | Main risks |
|---|---|---|
| Humanoid R6/R15 | Humanoid + existing Animator | Rig type mismatch, animation ownership, missing Animator |
| Non-Humanoid Motor6D | AnimationController + Animator | Missing/incorrect joints, root/assembly setup |
| Bone/skinned MeshPart | AnimationController + Animator where supported by authored rig | Bone names/hierarchy, imported skin weights, animation target mismatch |
| Static MeshPart/Model | No Animator | Pivot, bounds, PBR/lighting appearance |
| Constraint-driven model | Prefer static display unless the preview truly requires procedural motion | Viewport physics is limited; no full Workspace simulation |

## Material and lighting

ViewportFrame exposes Ambient, LightColor and LightDirection. Use a consistent key/fill direction and neutral ambient so item colors remain comparable. A Sky child may be used as a cubemap for reflections when appropriate.

Known differences:
- no shadows and no post-processing;
- Neon and Glass render at the lowest quality;
- SurfaceAppearance metalness can differ due to viewport environment lighting scales;
- texture maps can stream after the model appears.

Do not solve every appearance mismatch by increasing brightness or adding fake neon. Check texture content, normals, roughness/metalness maps, transparency, color maps and viewport lighting separately. Test in Studio with the actual asset.
