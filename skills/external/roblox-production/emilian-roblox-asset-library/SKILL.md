---
name: roblox-asset-library
description: Source, generate, compare, validate, import, inspect, catalog, organize, replace, and optimize Roblox assets across audio, particles, textures, skyboxes, materials, models, props, weapons, tools, vehicles, avatar accessories, clothing, faces, hair, animations, and genre-specific packs. Use when a Roblox task needs asset discovery, Creator Store or inventory search, provenance and rights checks, safe Studio insertion, asset-library organization, batch loading, or an audit of existing assets. Never trust hardcoded asset IDs without current verification.
---

# Roblox Asset Library

Build a traceable, production-safe asset library instead of copying opaque IDs. Cover the full upstream taxonomy while treating every asset as untrusted until its owner, rights, contents, runtime cost, and in-game result have been checked.

## Required reads and gates

1. Read the applicable `AGENTS.md` before asset work.
2. Read [references/category-guide.md](references/category-guide.md) for every request.
3. Read [references/import-checklist.md](references/import-checklist.md) before inserting, uploading, generating, or changing assets in Studio.
4. Read [references/catalog-schema.md](references/catalog-schema.md) when comparing multiple candidates or recording approved assets.
5. Read [references/runtime-loading.md](references/runtime-loading.md) before writing preload, batch-load, or runtime asset code.
6. Read [references/library-audit.md](references/library-audit.md) when auditing an existing filesystem or Studio asset library.
7. Use `$roblox-docs` to verify current APIs, Creator Store behavior, ownership requirements, limits, moderation behavior, and platform policy whenever they affect the result.
8. Use `imagegen` and the root art pipeline for raster art. Generate and approve one representative asset per category before batching.

The imported source at `../roblox-game-developer/resources/asset_library.md` is an upstream idea bank only. Its IDs are unverified placeholders, unrelated entries reuse the same IDs, and its loader snippets are not production-safe. Use its categories for inspiration; never copy its IDs, license labels, or loading code into a game.

## Non-negotiable rules

- Do not call an asset "royalty free," "licensed," "safe," or "approved" without evidence that applies to the intended use.
- A free price, verified creator badge, successful insert, or visible thumbnail does not by itself prove usage rights.
- Never purchase a paid asset automatically. Present the candidate, price, creator, destination owner, and required user action.
- Never insert a cross-owner inventory result until the user explicitly approves moving that creator's asset into the destination experience.
- Never execute code bundled in an inserted model merely to see what it does. Inspect it statically first.
- Never use arbitrary `InsertService:LoadAsset` calls as a general runtime asset system.
- Never invent asset IDs, creator details, license evidence, performance measurements, or moderation status.
- Do not silently replace or delete an existing production asset. Preserve references, record the migration, and verify consumers.
- Keep all candidate imports isolated until review is complete.

## Choose the correct path

| Need | Preferred path |
| --- | --- |
| Reuse an asset already owned by the experience | Search universe, owning group, then user inventory |
| Find a public free or paid asset | Search Creator Store with an explicit type and relevant filters |
| Create bitmap UI, textures, icons, banners, or store art | Use `imagegen`, process it according to `AGENTS.md`, then upload it |
| Create a material variant | Use Studio material generation, then review tiling, scale, and mobile rendering |
| Create a bounded custom mesh | Use mesh generation with an explicit size and triangle budget, then inspect it |
| Create a configurable primitive-built prop | Use procedural-model generation and review the inserted result immediately |
| Import a user-supplied asset ID | Resolve its current metadata and ownership first; then insert into quarantine |
| Audit existing game assets | Inspect the game tree, scripts, references, ownership records, and runtime behavior |
| Implement preload or batch utilities | Follow [references/runtime-loading.md](references/runtime-loading.md) |

Do not generate an asset when an approved project-owned asset already meets the brief. Do not use marketplace search when the task is specifically to create original art.

For an audit, follow [references/library-audit.md](references/library-audit.md). Do not classify a file or Studio instance as orphaned merely because a text search missed dynamic catalog lookup, attributes, packages, generated paths, or dashboard-only use.

## End-to-end workflow

### 1. Establish the asset brief

Capture the smallest useful brief before searching or generating:

- semantic key and category;
- gameplay purpose and target instances;
- required asset type;
- style, dimensions, scale, rig, and technical constraints;
- ownership destination: user, group, or universe;
- free/paid budget and whether paid candidates are allowed;
- performance budget and target devices;
- required provenance or licensing evidence;
- acceptance test and replacement/migration constraints.

If the request spans categories, split it into category batches and select one representative item from each batch first.

### 2. Select the correct Studio

Before any Studio mutation:

1. Call `list_roblox_studios`.
2. Confirm the active place matches the request. If multiple plausible places are open, ask instead of guessing.
3. Call `set_active_studio` when needed and `get_studio_state` before using a DataModel-specific tool.
4. Inspect the existing asset folders and relevant consumers before creating a new structure.

### 3. Discover candidates

Prefer this source order unless the user specifies otherwise:

1. current universe inventory;
2. destination owner's group inventory;
3. destination user's inventory;
4. Creator Store;
5. original generation or commissioned/custom creation.

For `search_asset`:

- always set `assetType`; cross-type discovery requires separate searches;
- use an explicit `scope` when owner, marketplace, group, or price matters;
- default Creator Store searches to `verifiedCreatorsOnly: true` unless the brief requires broader results;
- apply audio duration, tags, facets, and price filters only where supported;
- preserve the returned `context`, source, creator ID/name, type, price, and asset ID;
- surface cross-owner results before insertion and obtain explicit consent;
- treat thumbnails as preview evidence, not proof of contents or rights.

Compare a short list rather than dumping raw results. Report each candidate's name, ID, type, creator, source, price, rights status, likely fit, and unresolved risks. Do not automatically choose the first search result.

### 4. Review before production insertion

When the user authorizes insertion or a candidate must be inspected:

1. Create or reuse an inert review folder such as `ServerStorage.__AssetReview`.
2. Insert with the known `assetName`, `assetType`, and explicit `parentPath`.
3. Search the imported hierarchy for every `LuaSourceContainer`, remote, prompt, constraint, sound, animation, mesh, texture, package link, and unexpected service reference.
4. Inspect scripts statically. Reject or strip executable content from the temporary copy unless it is explicitly required, understood, and approved.
5. Record descendant counts, physical behavior, scale, pivot, attachments, collisions, streaming implications, and category-specific cost.
6. Use a controlled `Workspace.__AssetPreview` copy only when visual or physics review requires Workspace. Keep production systems disconnected during preview.
7. Never let an unreviewed candidate become a dependency of live scripts, UI, or persistent data.

Use [references/import-checklist.md](references/import-checklist.md) as the pass/fail gate.

### 5. Normalize and integrate

For approved assets:

- apply project naming and folder conventions;
- preserve a stable semantic key separate from the numeric content ID;
- normalize pivot, scale, anchoring, collision groups, attachments, materials, and LOD strategy;
- remove only unwanted content inside the newly imported candidate; do not alter unrelated project instances;
- move or rebuild the reviewed asset in the correct project-owned folder;
- update all intended references atomically and keep a rollback path for replacements;
- keep server-only assets out of replicated containers and avoid replicating unused source models;
- prefer native Roblox UI and materials where an image or model adds no real value.

### 6. Verify by category and in runtime

Apply every relevant gate in [references/category-guide.md](references/category-guide.md). Then:

1. run the smallest representative Play test;
2. inspect output for loading, permission, moderation, and script errors;
3. capture the player-visible result when visual placement matters;
4. validate mobile/device layout with `$roblox-device-testing` when UI or touch targets are involved;
5. use `$roblox-scene-analysis` or `$roblox-performance-profiling` when asset memory, rendering, physics, streaming, or frame cost is material;
6. stop Play and remove only clearly scoped temporary preview instances created by this task.

An asset is not approved merely because its ID resolves. It must work in the destination experience and satisfy the brief.

### 7. Catalog the result

Record approved and rejected decisions using [references/catalog-schema.md](references/catalog-schema.md). At minimum preserve:

- stable semantic key and category;
- content ID and asset type;
- source query or generation brief;
- creator and destination owner;
- price and acquisition status;
- rights evidence and verification date;
- security inspection result;
- performance and device notes;
- review status, Studio path, consumers, and replacement history.

Use statuses `candidate`, `quarantined`, `approved`, `rejected`, `deprecated`, and `blocked`. Never encode `approved` when evidence is missing.

## Batch operations

- Approve one representative asset per category before a full batch.
- Use arrays for work queues and explicit expected counts. Never use `#table` to count a dictionary.
- Bound concurrency and rate. Keep one result record per requested key, including failures and error text.
- Make callbacks or completion signals fire exactly once.
- Retry only transient failures with a limit and backoff; do not turn failures into empty success.
- Do not start production integration until all required batch items have a recorded outcome.
- For preload code, preload project-approved instances/content only; do not use preloading as an availability or rights check.

## Organization baseline

Adapt to the project rather than forcing a parallel hierarchy. Where no convention exists, use a source-of-truth layout similar to:

```text
ReplicatedStorage/
  Assets/
    Models/{Environment,Weapons,Vehicles,Characters}
    Audio/{Music,SFX,UI,Ambient}
    Visual/{Images,Particles,Materials,Skyboxes}
ServerStorage/
  AssetSources/
  __AssetReview/
```

Keep catalog metadata in version-controlled project files when the project has a source pipeline. Do not expose private acquisition notes or credentials to replicated code.

## Completion report

Report:

- brief and categories covered;
- source and search/generation method;
- selected and rejected candidates with reasons;
- owner, price, and rights evidence status;
- security and performance findings;
- inserted/changed paths and catalog entries;
- Play/device/profiler checks performed;
- remaining approval, purchase, moderation, or publishing steps.

Separate verified facts from unresolved external state. If an asset still needs a purchase, owner approval, moderation, or dashboard configuration, mark the task accordingly rather than claiming production readiness.

## References

- [Category guide](references/category-guide.md): complete taxonomy and per-category quality gates.
- [Import checklist](references/import-checklist.md): safe search, quarantine, inspection, integration, and runtime review.
- [Catalog schema](references/catalog-schema.md): provenance, rights, security, performance, and lifecycle fields.
- [Runtime loading](references/runtime-loading.md): safe preload and batch-loader requirements.
- [Library audit](references/library-audit.md): naming, duplicates, references, placeholders, provenance, and budget checks.
