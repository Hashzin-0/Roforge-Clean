# Roblox release gate matrix

Mark every applicable item `PASS`, `CONCERN`, `BLOCKED`, `NOT CHECKED`, or `NOT APPLICABLE` with evidence and date.

## Candidate and scope

- Exact branch/commit/version/place/universe identified.
- Dirty or generated changes understood.
- Intended release scope and deferred items documented.
- Build/sync/publish path reproducible for the candidate.
- Debug flags, placeholder IDs, test endpoints, and credentials absent from production paths.

## Gameplay and onboarding

- First-time player can enter, understand the immediate goal, and complete the first meaningful loop.
- Critical gameplay and progression paths pass representative manual tests.
- Death/reset/respawn, disconnect/rejoin, late join, duplicate input, and dependency failure recover safely where relevant.
- No S1/S2 open findings without explicit accepted mitigation.
- Regression coverage exists for prior critical defects.

## Networking, authority, and abuse

- Server validates payload type, shape, range, state, ownership, permission, and rate.
- Rewards, combat outcomes, inventory, progression, and purchases are server-authoritative.
- Remote replay/duplication and concurrent requests are handled safely.
- Suspicious behavior is observable without exposing detection internals or private data.
- User-generated/social inputs use appropriate platform moderation and permission boundaries.

## Persistence and recovery

- Not-found is distinguished from transient load failure; failed loads cannot overwrite valid data with defaults.
- Writes are concurrency-safe and shutdown behavior is bounded.
- Schema version and migration path are tested with representative old/current/corrupt data.
- Session ownership, retries, idempotency, teleports, and reconnect behavior are covered.
- Rollback/forward-repair and support diagnostics are documented for high-risk changes.

## Monetization and economy

- Product/pass/entitlement identifiers and destination owner are verified externally.
- Receipt processing is server-side, idempotent, retry-safe, and grants exactly once.
- UI does not claim success before authoritative fulfillment.
- Prices and purchase prompts use current platform data where required.
- Paid random items, trading, advertising, age/regional constraints, and disclosures have current policy evidence.
- Economy/progression changes have model, abuse, migration, and rollback evidence.

## Assets and content

- Required assets resolve for the destination and have ownership/rights evidence.
- No unreviewed model scripts, remotes, or dependencies.
- Placeholder, missing, duplicated, deprecated, or orphaned assets are resolved or accepted.
- Moderation state for critical content is verified where observable.
- Audio, animation, mesh, texture, and package dependencies are cataloged.
- Content matches the target audience and experience settings.

## UI, devices, accessibility, localization

- Target phone/tablet/desktop/console/VR profiles are tested as applicable.
- Safe areas, orientation, clipping, focus/navigation, touch targets, and input switching work.
- Important state is not conveyed by color or audio alone.
- Motion-sensitive effects have an appropriate reduction path where needed.
- Dynamic text, localization expansion, placeholders, font coverage, and embedded image text are reviewed.
- Player-facing text is proofread and no test/debug copy remains.

## Performance and reliability

- Current candidate meets project frame-time, memory, load, network, and instance/triangle budgets on representative targets.
- Critical spikes and scene leaks are investigated with source evidence.
- Long-session/repeated-round behavior is tested proportionally to persistence and leak risk.
- Failure of optional content/services degrades gracefully.
- Console output has no unexplained release-impacting errors.

## Analytics, privacy, and operations

- Each telemetry event has a decision purpose and collects no unnecessary sensitive data.
- Consent, audience, retention, deletion/export, and privacy requirements are verified when applicable.
- Dashboards/alerts/diagnostics needed for launch are observable and access is confirmed.
- Known-issues, incident response, rollback, communication, and support ownership are documented.
- Live configuration/content has versioning, staged rollout, and kill-switch/rollback where risk warrants.

## Store and external configuration

- Publishing permissions and correct user/group ownership verified.
- Experience name, description, icon, thumbnails, audience/content settings, supported devices, and localization are current.
- Products, passes, badges, private servers, teleports/reserved places, and external integrations are configured as designed.
- Required policy/legal/privacy/attribution material is complete and current.
- Every inaccessible dashboard item remains `NOT CHECKED`, not assumed.
