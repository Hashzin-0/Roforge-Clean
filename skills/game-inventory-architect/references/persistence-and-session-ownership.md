# Persistence and session ownership

## One owner for the profile lifecycle
The player profile must have one authority responsible for:
- acquiring session ownership;
- loading and validating persisted data;
- applying schema migrations;
- exposing a server-local session copy;
- scheduling autosaves and critical checkpoints;
- handling transient failures and unknown write outcomes;
- releasing the session lock only when safe.

Inventory modules should receive a profile/session interface, not create their own DataStore key or autosave loop. If a project already uses ProfileStore or another maintained library, integrate through it rather than layering another lock. If it uses a custom service, inspect its invariants before replacing anything.

## DataStore design
Roblox recommends a small fixed set of DataStores and often one or a few keys per player, provided the profile fits the per-key size and throughput limits. Keep related state that must change atomically together. Split only when access patterns or size justify it and define cross-key consistency.

The documented maximum value size is 4,194,304 bytes per key. Do not design to the hard ceiling; leave room for metadata, schema growth and serialization variance. Avoid storing models, Instances, duplicated static definitions, cached thumbnails or large histories.

Load at session start and mutate the in-memory profile. Save periodically, on leave, on shutdown and at critical checkpoints. A write on every slot move or UI interaction is wasteful and fragile.

## UpdateAsync and ordering
Use UpdateAsync for read-modify-write operations that may race with another server. Its callback cannot yield. SetAsync can overwrite a concurrent update because it does not first read the latest value. UpdateAsync consumes both read and write request budget.

Process writes for a key in order. A delayed retry of an older snapshot can overwrite a newer successful save. A failed request may have an unknown outcome: the backend might have completed the write even though the server did not receive success. Do not blindly repeat a non-idempotent reward or transfer. Use operation IDs, durable markers and verification reads where appropriate.

## Session locking
A session lock identifies the server that currently owns the profile. A second server must not independently load and save the same player inventory while the first session is still active. Define lock ownership, stale-session recovery, timeout/heartbeat behavior, release semantics and what happens when a server crashes.

ProfileStore is a third-party library designed around player profile caching, autosaving and session locking. It is not a Roblox engine service. Its README states it is player-data-oriented and not intended for global state/leaderboards. Check current documentation and license before adoption. Do not run custom session locks in parallel with a library that owns this lifecycle.

## Retry policy
- Retry only transient failures.
- Use bounded exponential backoff with jitter and a maximum attempt/delay.
- Do not retry malformed data, invalid keys or permission errors as if transient.
- Avoid synchronized autosaves across all players/servers; stagger initial offsets.
- Check GetRequestBudgetForRequestType and avoid exhausting budgets with unnecessary reads/writes.
- Record safe diagnostics without exposing sensitive profile contents.

## Schema migration
Persist an integer SchemaVersion. Each migration should:
1. accept a known prior version;
2. validate expected fields/types;
3. transform deterministically;
4. be safe to rerun or guarded against duplicate application;
5. preserve unknown data only when the schema policy permits it;
6. update SchemaVersion after successful transformation;
7. be tested against representative old profile fixtures.

Never silently reset a profile because one field is missing. Distinguish first-time profile, known legacy shape, partial/corrupt data and transient load failure. If the profile cannot be safely interpreted, fail closed and provide recovery/diagnostics rather than overwriting valuable data with defaults.

## MemoryStore
MemoryStore is for high-throughput, low-latency ephemeral shared data with expiration. It can coordinate cross-server listings, short-lived auction state, queues and temporary reservations. It is not durable player inventory storage. An auction that outlives a MemoryStore TTL needs a durable source of truth and reconciliation.

## Testing
Use an isolated test experience and test keys. Never enable Studio API access against production data casually. Test throttling, transient failures, server shutdown, crash/rejoin, two-server join races, stale locks, migrations, unknown write outcomes and profile size.
