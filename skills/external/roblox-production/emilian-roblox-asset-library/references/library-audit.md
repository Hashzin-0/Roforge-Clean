# Roblox asset library audit

Audit both source files and the live place when both participate in the asset pipeline. Keep observed facts separate from inferred reachability.

## Establish scope and standards

- Read project naming/folder conventions, art/audio direction, catalog schema, and performance budgets.
- Identify source-of-truth directories, generated outputs, upload manifests, Studio folders, packages, dashboard/store art, and runtime catalogs.
- Record the candidate branch/build/place and whether the audit is filesystem-only, Studio-only, or end-to-end.
- Do not impose generic lowercase, underscore, power-of-two, format, or size rules unless the project or current platform workflow requires them.

## Inventory

For every asset, record where observable:

- semantic key, content ID, type, source file, Studio path, and consumers;
- dimensions/duration/size/part or mesh counts and relevant runtime cost;
- creator/destination owner, rights evidence, moderation/availability, and review status;
- generated/source relationship and variants;
- last known replacement/deprecation state.

Normalize content IDs before comparisons so equivalent forms are not counted separately.

## Checks

### Naming and organization

- inconsistent semantic keys or filenames;
- duplicate keys, case-only collisions, ambiguous variants, and category drift;
- production assets in quarantine/temp/test folders;
- raw IDs scattered outside the catalog/source of truth;
- server-only sources unnecessarily replicated to clients.

### References

- catalog entries pointing to missing files/instances/content;
- Studio consumers with empty, placeholder, invalid, deprecated, or unknown IDs;
- source assets with no confirmed consumer;
- duplicate content IDs serving unrelated semantic keys;
- consumers bypassing approved fallbacks or preload priorities.

Classify reachability:

- `CONFIRMED USED`: direct consumer or runtime evidence;
- `POSSIBLY USED`: dynamic lookup, attribute, package, generated path, dashboard use, or incomplete search;
- `CONFIRMED ORPHANED`: all known resolution paths checked and no consumer remains;
- `UNKNOWN`: insufficient evidence.

Never delete from an audit. Recommend deletion only for `CONFIRMED ORPHANED` items with a recovery path.

### Quality and pipeline

- wrong type for the consumer (`Image`/`Decal`, audio, animation, package, mesh);
- mismatched aspect ratio, alpha, tiling, compression, duration, loop, rig, attachment, pivot, scale, or collision;
- missing generated variants or stale processed outputs;
- placeholder/test/WIP content in production paths;
- unreviewed scripts/remotes/package dependencies in imported models;
- absent creator, rights, or destination-owner evidence.

### Cost and reliability

- oversized or duplicated textures/audio/meshes based on project budgets;
- unnecessary preload entries and critical content absent from the preload/fallback plan;
- high descendant/part/material/texture counts and replication waste;
- broken or permission-blocked content in the destination experience;
- no fallback for critical audio/visual assets.

Use actual profiler/scene evidence for performance conclusions; file size alone is not runtime cost.

## Report

```text
Scope and evidence
Inventory summary by category/status
Blockers: missing, unsafe, unavailable, or unlicensed critical assets
Naming/organization findings
Duplicate and raw-ID findings
Reference findings by confidence
Quality/pipeline findings
Performance/reliability findings
Prioritized remediation with verification and rollback
Unknowns and external checks
```

Give every finding a file/Studio path or semantic key, severity, evidence, and recommended owner. Preserve `UNKNOWN` instead of inventing a clean bill of health.
