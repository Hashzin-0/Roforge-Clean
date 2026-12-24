# Roblox asset category guide

Use this taxonomy to turn a broad request into separate, testable asset briefs. An asset can belong to more than one category; apply every relevant gate.

## Category matrix

| Family | Subcategories | Typical source or tool | Core acceptance gates |
| --- | --- | --- | --- |
| Audio | music, UI, gameplay, ambient, weapons | owned inventory or Creator Store `Audio` search | ownership/use evidence, availability in the destination, duration, loop quality, loudness balance, memory, category fit |
| Particles and VFX | magic, impact, weather, environmental | reviewed models/images or purpose-built emitters | texture provenance, emission rate, lifetime, transparency, overdraw, mobile readability, cleanup |
| Textures and images | materials, UI, decals, surface art | image generation, owned images, Creator Store `Image` search | correct asset type, aspect ratio, alpha, tiling, filtering, text policy, device readability |
| Skyboxes | day, night, weather, space, underwater | project-owned six-face sets or reviewed packages | coherent faces, seams, orientation, rights for every face, lighting compatibility, memory |
| Materials | terrain/surface materials and variants | native materials or material generation | tiling scale, color response, PBR consistency, readability, target-device rendering |
| Environment models | nature, urban, medieval, interiors, props | owned models, reviewed Creator Store models, generated mesh/model | scripts, topology/part count, pivot, scale, collisions, anchoring, streaming, style |
| Weapons and tools | melee, ranged, utility, held props | custom/project-owned model preferred | no bundled combat authority, grip/attachments, animation fit, collisions, replication, silhouette |
| Vehicles | ground, air, water | custom or deeply reviewed model/package | scripts/remotes, seats, constraints, network ownership, mass, collision, physics stability, mobile controls |
| Character assets | accessories, faces, hair, classic/layered clothing, animations | creator inventory or verified current source | intended avatar/rig compatibility, attachments, ownership, moderation, deformation, animation ownership |
| Game-specific packs | racing, RPG, tycoon, simulator, project-defined themes | curated set of individually reviewed assets | coherent art direction, complete manifest, provenance per item, dependencies, duplicates, aggregate budget |

## Audio

Split searches by actual purpose. A music track is not a substitute for a short UI sound, and one sound ID must not be assigned to unrelated events merely to fill a table.

Check:

- current creator/owner and evidence for intended use;
- whether the destination experience can load it;
- exact duration and whether it must loop;
- clean start/end and loop seam;
- perceived level against the game's existing mix;
- `SoundGroup`, rolloff, spatial/non-spatial placement, and concurrency plan;
- explicit fallbacks when loading or moderation prevents playback;
- preload priority only for critical, frequently needed sounds.

Subcategories:

- music: menu, exploration, combat, victory, suspense, event;
- UI: click, hover, open, close, notification, error, success, typing;
- gameplay: jump, land, footsteps, collect, power-up, damage, reload, explosion;
- ambient: wind, rain, fire, water, forest, cave, traffic, crowd;
- weapons/tools: shots, impacts, swings, spells, beams, tool loops.

## Particles and visual effects

Particle "assets" often combine a texture with project-authored emitter settings. Review both independently.

Check:

- texture source and alpha edges;
- emitter rate, lifetime, speed, size, transparency, color, light emission, and orientation;
- maximum simultaneous emitters and particles during worst-case gameplay;
- transparent overdraw and screen coverage;
- deterministic disable/cleanup behavior;
- visibility on low graphics settings and small screens;
- no blood/gore or other content that conflicts with the game's audience and current policy.

Subcategories include magic, smoke, fire, sparks, beams, dust, splashes, explosions, rain, snow, leaves, and embers.

## Textures, UI images, and skyboxes

Follow the root `AGENTS.md` art pipeline for ratios, background isolation, generated text, uploads, and Play-mode QA.

Check:

- whether the consumer requires `Image`, `Decal`, texture content, or a native/material solution;
- exact aspect ratio and whether the object is full-bleed or isolated;
- alpha fringe, compression, seams, tiling, and visible stretching;
- text remains dynamic unless static generated text was explicitly approved and manually verified;
- readability at intended UI sizes and device classes;
- all six skybox faces belong to the same approved set and align without visible seams;
- store art remains separate from in-game asset wiring.

Subcategories include material textures, UI icons, frames, buttons, badges, banners, cube faces, floor art, signs, gradients, and skybox sets.

## Models, props, weapons, tools, and vehicles

Treat all imported hierarchies as untrusted packages, even when the thumbnail and creator look reputable.

Check:

- every `LuaSourceContainer`, remote, prompt, package link, constraint, sound, animation, texture, and mesh;
- part/mesh/triangle and material counts against the actual scene budget;
- pivot, scale, orientation, attachments, and naming;
- anchored state, collision fidelity, mass, density, and collision groups;
- streaming behavior, replication destination, and network ownership;
- invisible geometry, excessive unions, high-resolution textures, and duplicate content;
- style consistency from gameplay camera distance;
- no client-supplied combat, reward, or ownership authority in bundled code.

Vehicle review additionally covers seats, chassis constraints, stability at speed, reset behavior, mobile controls, and server/client authority. Weapon review additionally covers grip/attachments, animation rig, hit detection boundaries, and server-authoritative outcomes.

## Character assets

Do not assume a catalog item fits every avatar type or that an animation can be used by the destination owner.

Check:

- avatar and rig target, including R6/R15 or project-specific rigs;
- attachment names and transforms;
- layered/classic clothing compatibility and deformation;
- animation ownership, rig mapping, priority, loop behavior, and transitions;
- moderation and destination availability;
- clipping across representative body shapes and existing equipment;
- runtime memory and the number of unique textures/meshes per character.

Subcategories include hats, hair, face assets, accessories, shirts, pants, layered clothing, emotes, locomotion, combat, and interaction animations.

## Game-specific collections

Examples:

- racing: tracks, checkpoints, barriers, flags, pit props, stands, vehicles;
- RPG: dungeons, caves, interiors, merchants, guards, creatures, loot props;
- tycoon/simulator: factories, conveyors, machines, droppers, offices, labs;
- project-defined: biome, event, faction, rarity, or seasonal collections.

A pack is approved only when each item has its own catalog entry or a manifest with equivalent per-item evidence. Check shared dependencies, duplicate IDs, style cohesion, aggregate memory/physics cost, and replacement boundaries. Never approve a whole pack solely because one model looked safe.

## Source-versus-generate decision

Prefer existing project-owned assets when they meet the brief. Generate original assets when a consistent bespoke style matters, marketplace provenance is unclear, or the required shape does not exist. Prefer native Roblox primitives/UI/materials when they meet the visual goal with lower cost and fewer external dependencies.
