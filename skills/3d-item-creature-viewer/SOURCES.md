# Sources, research and provenance

Research date: 2026-12-08. Official Creator Hub documentation is authoritative for engine behavior. DevForum and GitHub resources are community references; their code must be reviewed and tested before adoption.

## Official Roblox documentation

- ViewportFrame guide: https://create.roblox.com/docs/ui/viewport-frames
- ViewportFrame API: https://create.roblox.com/docs/reference/engine/classes/ViewportFrame
- WorldModel API: https://create.roblox.com/docs/reference/engine/classes/WorldModel
- Camera API and ZoomToExtents: https://create.roblox.com/docs/reference/engine/classes/Camera
- Model API, GetBoundingBox, PivotTo and ScaleTo: https://create.roblox.com/docs/reference/engine/classes/Model
- Animator API: https://create.roblox.com/docs/reference/engine/classes/Animator
- AnimationController API: https://create.roblox.com/docs/reference/engine/classes/AnimationController
- Use animations: https://create.roblox.com/docs/animation/using
- Animation Editor: https://create.roblox.com/docs/animation/editor
- ContentProvider and PreloadAsync: https://create.roblox.com/docs/reference/engine/classes/ContentProvider
- RunService and BindToRenderStep: https://create.roblox.com/docs/reference/engine/classes/RunService
- SurfaceAppearance: https://create.roblox.com/docs/reference/engine/classes/SurfaceAppearance
- Creator Store: https://create.roblox.com/docs/production/creator-store
- Creator Store Terms: https://en.help.roblox.com/hc/en-gb/articles/21308223046932-Creator-Store-Terms
- IP licensing for creators: https://create.roblox.com/docs/ip-licensing/creators
- Roblox Terms of Use: https://en.help.roblox.com/hc/en-us/articles/115004647846-Roblox-Terms-of-Use

## Community engineering references

- EgoMoose, ViewportFrame Model Fitter: https://devforum.roblox.com/t/viewportframe-model-fitter/1345611
  - MIT license is included in the linked Gist. Useful for fitting arbitrary model bounds to a viewport; its point-cloud fitting may be inaccurate for some MeshParts/CSG, so verify.
- Quenty/NevermoreEngine CameraUtils: https://github.com/Quenty/NevermoreEngine/blob/main/src/camera/src/Client/CameraUtils.lua
  - Repository license is MIT. Useful reference for bounding-sphere/box camera fit and sub-rectangle framing. Do not copy the entire engine module without dependency/context review.
- MistiikDev/VPFViewer: https://github.com/MistiikDev/VPFViewer
  - Repository LICENSE is MIT. The README requests credit and requires an additional Spring module from BlackShibe without a pinned URL/version. Repository showed 0 stars and 24 commits when researched. Treat as a study/reference, not a recommended drop-in dependency; inspect the dependency and implementation before use.
- Roblox DevForum, WorldModel performance documentation feedback: https://devforum.roblox.com/t/feedback-on-worldmodel/3953149
  - Roblox staff response states to create WorldModels only while needed and delete unused ones. This guidance is now present in the official WorldModel markdown.
- Roblox DevForum, ViewportFrame animation via WorldModel: https://devforum.roblox.com/t/adding-animation-to-a-player-clone-model-in-viewportframe/3277829
- Roblox DevForum, ViewportFrame performance discussion: https://devforum.roblox.com/t/viewportframe-performance-issues-for-displaying-items/1798310

## Asset candidates reviewed

These are research leads, not bundled assets. Recheck the live asset page, ownership/permission state, dependencies and exact license before production use.

| Asset | What was verified | License / use note |
|---|---|---|
| [FREE 20 Glow Sea Pets + 2 Bosses](https://create.roblox.com/store/asset/83878030835521) | Creator Store listing by TheAngelGaming1 describes 22 models, 100% Parts, Motor6D rigs, AnimationController, saved idle/walk/run/jump/attack sequences, no scripts/effects and 8,576 triangles total. | Listing says use in own games, including commercial games; no resale or redistribution. |
| [Cat Model — Rigged & Animated](https://create.roblox.com/store/asset/12009487310) | Listing describes MeshParts, Bones, Motor6Ds, AnimationController and saved animations. | Listing excerpt did not state a clear license. Verify asset permissions and current terms before shipping. |
| [Rigged, Studded and Animated Animals](https://create.roblox.com/store/asset/93354762307995) | Listing describes five animals and animations; page indicates 8 scripts. | License not verified; scripts require manual inspection. Do not insert blindly. |
| [Spooky Cute Pets — Free Sample](https://fanix3d.itch.io/spooky-cute-pets-free-sample) | Three rigged pets, idle and walk/fly loops, FBX/GLB/Blender files, PBR maps. | Listing states unlimited commercial/non-commercial use; no resale, redistribution, public model-library upload or AI training. Verify included license file. |
| [Hatchables Lite](https://gildedforge.itch.io/hatchables-lite) | Three free rigged/animated pet assets, Roblox-oriented, FBX/GLB. | Listing states personal/commercial use, no attribution, no resale/redistribution. Verify included license file. |
| [Animated Cube Pets Pack 3 Free](https://3d.sneznyj.com/assets/cube-pets-pack-3-free/) | Three animals, five animations each, FBX/GLB/Blend. | Listing states commercial use allowed; do not redistribute files or upload as Roblox models/UGC. |

Creator Store assets are not automatically open-source. Free access does not grant the right to repackage, resell or redistribute source files. Check Creator Store asset privacy and the specific creator's grant. Roblox IP licensing is separate from a model asset license: Pokémon and other third-party characters/trademarks require the relevant rights; a free model does not grant franchise rights.

## No bundled assets

No external model, animation, texture, library or binary asset is copied into this Skill. Links are discovery references only. All third-party resources remain subject to their own license and attribution requirements.
