# Libraries, assets and inspiration

## Camera-fit references

- EgoMoose ViewportFrame Model Fitter: MIT-licensed Gist linked from the DevForum resource. Useful for arbitrary bounds fitting and understanding camera/FOV geometry. It notes that point-cloud fitting can be inaccurate for some mesh/CSG cases.
- Quenty/NevermoreEngine CameraUtils: MIT-licensed repository. Contains bounding sphere/box fit, camera sub-rectangle framing and camera utilities. It is a substantial engine repository; reuse only the narrow required utility with license notice and without pulling unnecessary dependencies.
- MistiikDev/VPFViewer: MIT-licensed module with drag rotation, model caching and viewer lifecycle methods. README asks for credit and requires an additional Spring module attributed to BlackShibe without a pinned source/version. Direct source inspection found a nil dereference risk on the first string-based ShowModel call, TouchEnded connected to TouchMoved, touch movement overwritten by mouse coordinates, a hard PrimaryPart requirement, use of legacy SetPrimaryPartCFrame, and offscreen model caching instead of lazy viewport lifecycle. The repository had no stars and limited public adoption when researched. Treat as a study lead; audit source and dependency, do not install blindly.

## Asset discovery candidates

The current sources and license notes are in SOURCES.md. Prefer Creator Store assets with explicit permission for use in Roblox experiences or external packs with an included license. No model is bundled by this Skill.

Useful search terms:
- Roblox Creator Store: rigged pet, animated creature, Motor6D pet, Bone rig creature, AnimationController model, item preview model.
- External asset sites: free rigged animal FBX, free animated pet GLB, commercial-use stylized creature, low-poly animated companion.
- For a model viewer, prioritize varied silhouettes and rig structures over quantity: one static weapon, one Motor6D creature, one Bone/skinned creature and one humanoid rig form a useful test matrix.

## Reference examples

- Creator Hub ViewportFrame guide demonstrates static, camera-controlled and rotating models.
- Roblox Creator Store free sea-pet pack listing provides a concrete Motor6D + AnimationController candidate.
- Free cat model listing provides a Bone/skinned-rig inspection candidate, but its license must be confirmed independently.
- DevForum WorldModel documentation feedback is important for inactive-preview lifecycle design.

## Adoption rule

Before adding a dependency:
1. inspect the complete repository and commit history;
2. read LICENSE and dependency licenses;
3. inspect source for dynamic requires, obfuscation and external network access;
4. verify API compatibility and maintenance;
5. prototype in a separate test place;
6. record exact version/commit and attribution.

The skill is guidance, not an installer. It does not execute third-party code or fetch assets automatically.
