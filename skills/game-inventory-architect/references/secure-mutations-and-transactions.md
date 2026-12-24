# Secure mutations and transactions

## Intent-only remote contract
A remote should express what the player wants to do, not submit the resulting state.

Good request shape:

    {
        action = "Equip",
        itemInstanceId = "owned-record-id",
        targetSlot = "Companion",
        requestId = "unique-request-id",
    }

Do not accept client fields such as:
- new quantity or inventory delta;
- item definition object, rarity, roll, price or reward;
- target owner, currency amount or purchase result;
- arbitrary Instance path, module name, asset ID or property name.

The server resolves the item record and trusted definition from the active profile/catalog.

## Validation pipeline
For every request:
1. Bound payload size and argument count.
2. Validate types and table shape; reject unknown fields when practical.
3. Validate finite numbers, integer quantities and string lengths.
4. Validate action against an allowlist.
5. Resolve stable item IDs in the server-owned inventory.
6. Verify ownership, container, item state, capacity, slot compatibility and current session.
7. Verify context: character alive if required, proximity to world object/shop, zone access, quest state and cooldown.
8. Apply per-player/action rate limit.
9. Run the domain mutation and return an explicit result code/revision.
10. Emit a sanitized delta/snapshot only after the server commits.

Roblox's client-server security guidance explicitly warns that remotes, ProximityPrompts, ClickDetectors and Touched events can be abused. A server must not merely relay client claims to other clients.

## Atomic mutation pattern
For a synchronous in-memory operation:
- Validate all preconditions without yielding.
- Build the intended new state or a minimal mutation plan.
- Revalidate any mutable conditions that could have changed.
- Apply all related changes together.
- Increment inventory revision.
- Emit one authoritative result/delta.

If an operation needs a yielding network call, do not leave half-applied state exposed. Use an explicit pending/transaction state, reservation or lock and a recovery path. Avoid yielding inside a critical multi-record update.

## Idempotency
A client may resend after timeout or reconnect. For grants, purchases, trades, hatch results and other valuable operations, store a bounded operation/receipt ID in durable state. If the same operation is received again, return the prior result instead of granting again. Define retention/compaction for idempotency markers.

For developer products, use the receipt callback and PurchaseId to make the grant idempotent. Do not grant from a client prompt-finished event. Keep the receipt handler in one authoritative server-side place and handle every product.

## Conservation invariants
Treat inventory changes like accounting:
- source debit equals destination credit for transfers;
- sale removes the item and credits the server-calculated amount;
- consume removes exactly one valid unit before/with its effect;
- equip changes a reference/state, not ownership count;
- trade removes the outgoing item and grants the incoming item exactly once;
- hatch removes the egg and creates one creature with the same operation outcome.

For a transaction spanning two profiles, one profile save succeeding while the other fails is not a completed trade. Define a durable transaction journal/coordinator, deterministic lock order, recovery/reconciliation and user-visible pending state. If the product does not need trading, do not add this complexity.

## Rate limiting and abuse
Rate-limit requests by action and player, not only globally. Use server-side cooldowns, request quotas and context checks. The UI can debounce but cannot enforce security. Do not rely on ProximityPrompt MaxActivationDistance, ClickDetector range or client-side Enabled as the only authorization.

## Failure responses
Return stable result codes such as:
- InvalidRequest
- ItemNotOwned
- ItemUnavailable
- InvalidTargetSlot
- CapacityExceeded
- Cooldown
- NotInRange
- SessionUnavailable
- Conflict
- AlreadyProcessed
- PersistenceUnavailable

Do not leak internal DataStore errors or stack traces to the client. Log a correlation/request ID and safe diagnostic details server-side.
