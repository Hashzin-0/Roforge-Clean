---
name: roblox-release-readiness
description: Audit and report Roblox experience release, launch, publish, update, milestone, and go/no-go readiness. Use only when the user explicitly asks for a launch checklist, publishing preflight, release candidate audit, production-readiness review, milestone gate, or evidence-backed go/no-go decision. Cover gameplay, persistence, networking/security, monetization, policy, assets, UI/devices, accessibility/localization, performance, analytics/privacy, store metadata, ownership, operations, rollback, and external Creator Dashboard state without treating unverified items as passed.
---

# Roblox Release Readiness

Produce an evidence-backed gate, not a generic checklist filled with optimism. Separate local code/Studio evidence from publishing, moderation, policy, and dashboard state.

## Audit boundary

This workflow is read-only unless the user also asks to fix findings or write a report file. Do not publish, configure products, spend money, change external dashboards, message users, or mutate production data as part of an audit.

1. Read the applicable `AGENTS.md`, release scope, design acceptance criteria, known issues, test evidence, and repository state.
2. Read [references/gate-matrix.md](references/gate-matrix.md) and [references/readiness-report.md](references/readiness-report.md).
3. Confirm the exact experience/place, destination owner, candidate version, target audience/devices, and intended release type.
4. Select the correct Studio before inspection. Do not infer current Creator Dashboard state from local configuration.
5. Use `$roblox-docs` for current policy, monetization, privacy, publishing, moderation, age, localization, and platform requirements.

## Evidence statuses

Assign one status to every applicable gate:

- `PASS`: current evidence directly demonstrates the requirement;
- `CONCERN`: evidence exists but risk, exception, or incomplete coverage remains;
- `BLOCKED`: a known issue prevents safe release or required validation;
- `NOT CHECKED`: applicable but no current evidence was obtained;
- `NOT APPLICABLE`: rationale explains why the gate does not apply.

Never convert a failed tool/API call, missing log, inaccessible dashboard, or absent test into `PASS`. Record the observation failure.

## Gather current evidence

### Repository and scope

- candidate branch/commit/version and dirty working state;
- intended feature/content scope and documented exclusions;
- unresolved TODO/FIXME/HACK markers classified by risk, not raw count;
- configuration placeholders, test IDs, debug flags, secrets, and dev-only endpoints;
- reproducible source-to-place/publish workflow where the project uses one.

### Studio and runtime

- active place/universe and ownership context;
- critical gameplay path, onboarding, respawn/reset, reconnect, and failure recovery;
- console output and known runtime errors;
- current test results and environment limitations;
- representative device/input evidence;
- performance and scene/memory evidence tied to target devices.

### External state

- publishing/permissions, moderation, asset ownership, product/pass configuration, localization tables, age/content settings, store icon/thumbnails/description, analytics/operations dashboards;
- evidence date and source for every observed external item;
- explicit `NOT CHECKED` when access is unavailable.

## Apply the Roblox gate matrix

Use [references/gate-matrix.md](references/gate-matrix.md). Route evidence work to the narrowest skill:

- gameplay/manual QA -> `$roblox-playtesting`;
- deterministic logic -> `$roblox-unit-testing`;
- assets/ownership/placeholders -> `$roblox-asset-library`;
- devices, safe areas, localization layout, accessibility UI -> `$roblox-device-testing`;
- frame timing -> `$roblox-performance-profiling`;
- scene composition/memory -> `$roblox-scene-analysis`;
- economy/loot/progression/monetization value -> `$roblox-game-balance`;
- API/policy/platform facts -> `$roblox-docs`.

Do not rerun expensive or stateful checks without need. Reuse current, attributable evidence when it matches the candidate.

## Critical release blockers

Unless explicitly accepted by the responsible user with a documented mitigation, treat these as blockers:

- credible data-loss/corruption or load-failure overwrite risk;
- client-authoritative rewards, purchases, combat outcomes, inventory, or persistent state;
- non-idempotent purchase receipt/reward fulfillment;
- exposed credentials or private player data;
- critical path crash/hang/unusable onboarding;
- unresolved ownership/moderation failure for required assets;
- paid random-item, trading, advertising, age, privacy, or monetization behavior lacking required current policy review;
- release candidate cannot be identified or reproduced;
- no rollback/recovery path for a persistence/schema change;
- required external configuration is absent or unverified.

Avoid universal claims such as "zero warnings" or arbitrary soak durations. Use project risk and evidence to determine whether a warning or test duration is sufficient.

## Make the decision

Summarize three layers separately:

1. `LOCAL READINESS`: repository and local automated evidence;
2. `STUDIO READINESS`: live place and Play-mode evidence;
3. `EXTERNAL READINESS`: publishing, moderation, products, policy, dashboards, and operations.

Overall verdict:

- `GO`: all applicable critical gates pass and remaining concerns have accepted mitigations;
- `CONDITIONAL GO`: no unaccepted blocker, but named pre-launch conditions remain;
- `NO-GO`: one or more blockers remain;
- `INSUFFICIENT EVIDENCE`: the candidate cannot be responsibly classified.

Do not average gate statuses into a misleading score. One critical blocker can determine the verdict.

## Report

Use [references/readiness-report.md](references/readiness-report.md). Include exact evidence, dates, commands/tools, place/build identifiers, observation errors, blockers, accepted risks, owners, and next checks. If fixes are requested, implement them in a separate phase and rerun only the affected gates plus relevant regressions.

## References

- [Gate matrix](references/gate-matrix.md): Roblox-specific release domains and evidence expectations.
- [Readiness report](references/readiness-report.md): local/Studio/external split and go/no-go record.
