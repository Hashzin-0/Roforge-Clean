# Asset pipeline and compatibility

## Asset intake

For each display asset, record source URL or Creator Store asset ID, creator/owner and retrieval date, license/permission evidence and attribution requirements, model hierarchy and part/mesh count, triangle/vertex count where available, rig type and joints/bones, root/pivot, animation IDs/sequences and permissions, texture maps and SurfaceAppearance dependencies, script/ModuleScript count and review status, and known Studio import issues.

## Import and rig checks

For FBX/GLB imports, verify:
- scale and axis orientation;
- root part and assembly root;
- MeshPart/Bone hierarchy and skinning;
- Motor6D or Bone names expected by the animation;
- animation clip targets and priority;
- texture and SurfaceAppearance map assignments;
- pivot and bounding box;
- whether the rig animates in Studio and in a ViewportFrame WorldModel.

An animation imported alongside a mesh does not guarantee the rig hierarchy survived import. Check the final Studio Explorer hierarchy, not only the import preview.

## Scripts and supply chain

Treat Creator Store models and external project files as untrusted until inspected. Review all Script, LocalScript, ModuleScript, package dependencies, linked source, remote require calls, obfuscated strings, asset loaders, HTTP calls and hidden descendants. Never run unknown scripts just to see whether the model renders.

For preview-only models, remove or disable gameplay scripts, prompts, click detectors, sounds and unrelated effects from the display clone. Do not edit the original asset in a way that destroys provenance.

## Licensing and intellectual property

Free download does not equal open source. Record the exact creator grant. Do not redistribute model files, animation source, textures or packaged assets unless the license permits it. Keep third-party files out of this Skill unless the license and attribution are explicitly compatible.

A model license does not grant permission to use a third-party franchise character, name, logo or trademark. Pokémon-inspired originals should be visually distinct unless the game has the appropriate rights.
