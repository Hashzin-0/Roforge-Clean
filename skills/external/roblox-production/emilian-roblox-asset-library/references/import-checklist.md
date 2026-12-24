# Asset import checklist

Use this checklist for every external asset inserted into or generated inside Studio.

## Preflight

- [ ] The active Studio instance and destination experience are confirmed.
- [ ] The asset brief, category, type, target path, owner, and budget are explicit.
- [ ] Existing project/universe/group/user assets were checked before public search.
- [ ] The candidate's source, creator, price, and current metadata were recorded.
- [ ] Rights evidence is verified or clearly marked pending.
- [ ] Cross-owner insertion has explicit user consent.
- [ ] Paid acquisition is left to the user; no purchase is attempted automatically.

## Candidate comparison

- [ ] Search used the exact asset type and intended scope.
- [ ] Marketplace filters match the brief.
- [ ] More than a thumbnail/title was used to judge production fit.
- [ ] At least one alternative was considered when the first result has unresolved risk.
- [ ] The selected candidate and rejected candidates have concise reasons.

## Quarantine insertion

- [ ] The candidate is inserted under an inert folder such as `ServerStorage.__AssetReview`.
- [ ] `assetName`, `assetType`, asset ID, source, and parent path are explicit.
- [ ] No production script, UI, remote, datastore, or persistent system references it yet.
- [ ] Workspace preview uses an isolated copy and cannot affect live gameplay systems.

## Static security review

Search the full candidate hierarchy, not only immediate children.

- [ ] Every `LuaSourceContainer` is located and read before any code can run.
- [ ] Unexpected `Script`, `LocalScript`, `ModuleScript`, remotes, bindables, prompts, and package links are rejected or removed from the temporary copy.
- [ ] Required code has an understood purpose, trust boundary, and explicit approval.
- [ ] No obfuscated source, dynamic `require` of unknown modules, arbitrary asset loading, hidden HTTP behavior, or unexplained telemetry remains.
- [ ] No client code grants currency, inventory, purchases, combat outcomes, or persistence authority.
- [ ] External sounds, animations, images, meshes, and textures inside the candidate are separately recorded.

Useful Studio inspection sequence:

1. `search_game_tree` at the quarantine path with sufficient depth.
2. Search `instance_type: "LuaSourceContainer"` under that path.
3. Search remotes, prompts, constraints, sounds, animations, meshes, and packages by type or keywords.
4. `inspect_instance` for the root and every suspicious descendant.
5. Read source with the applicable script-reading tool; do not execute it.

## Technical review

- [ ] Category-specific checks in `category-guide.md` pass.
- [ ] Names, pivot, scale, orientation, attachments, and folder placement follow project conventions.
- [ ] Anchoring, collisions, constraints, mass, and network ownership are intentional.
- [ ] Part, mesh, texture, material, sound, animation, and descendant counts are reasonable for the scene budget.
- [ ] Streaming/replication behavior is appropriate.
- [ ] UI and textures preserve their intended aspect ratio and asset type.
- [ ] Avatar/animation assets match the intended rig and destination owner.

## Integration and runtime

- [ ] Only the reviewed hierarchy is promoted into a production folder.
- [ ] Stable semantic catalog keys are used by code instead of scattered raw IDs.
- [ ] Replacements preserve a rollback path and enumerate all consumers.
- [ ] The smallest representative Play test succeeds.
- [ ] Output contains no new loading, permission, moderation, or script errors.
- [ ] Visual, audio, physics, UI, and input behavior meet the brief.
- [ ] Relevant device, scene, memory, or profiler checks were run.
- [ ] The final catalog record contains provenance, rights, security, performance, integration, and review evidence.

## Cleanup and decision

- [ ] Temporary preview instances created by this task are removed or clearly retained for review.
- [ ] Unrelated project instances were not changed.
- [ ] Rejected assets remain out of production and have a recorded reason.
- [ ] Unresolved purchase, moderation, ownership, licensing, or publishing work is marked `blocked` or `candidate`, never `approved`.
