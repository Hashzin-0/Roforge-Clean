# State, data flow and the client-server boundary

## State ownership matrix

| State category | Examples | Source of truth | UI responsibility |
|---|---|---|---|
| Ephemeral view state | active tab, selected card, open tooltip, current search text | owning component/controller | Own and discard on unmount unless product behavior says otherwise |
| Client presentation state | panel open, local animation phase, local focus | client UI manager/controller | Render locally; never treat as gameplay authority |
| Replicated read model | displayed currency, owned item summary, quest progress | server publishes approved data | Subscribe/render; do not locally grant or mutate authoritative values |
| Server-authoritative domain state | currency, inventory ownership, purchases, trades, permissions | server domain service/persistence | Send intent; show pending/result/error; accept authoritative result |
| Shared immutable configuration | public item definitions, UI tokens, enums | versioned shared modules | Read only; never store secrets here |

Avoid duplicating the same state in a component, global store, controller and replicated Value object. Pick one owner and expose read-only selectors or events to consumers.

## Data flow

Recommended flow for a purchase button:

1. Button emits PurchaseRequested(itemId).
2. Shop controller validates local input shape and current view context.
3. Client adapter sends a request using a defined RemoteEvent/RemoteFunction contract.
4. Server validates player, item identifier, price, eligibility, ownership, rate and current authoritative state.
5. Server executes the transaction and publishes an authoritative result/read-model update.
6. Client adapter normalizes success/failure into a typed result.
7. Controller updates pending/error feedback and renders the latest server-owned state.

The client may disable a button for usability, but the server repeats every security-relevant check. Never trust price, balance, ownership, permissions, Instance paths or arbitrary module names supplied by the client.

## Remote contracts

Define for each remote: stable name and direction; request schema and size limits; response/event schema; authentication context (Player supplied by Roblox server event); authorization and state validation; rate limit and idempotency behavior if repeated requests can mutate state; safe error codes; and versioning/deprecation plan.

Use RemoteEvent for asynchronous notifications/commands that do not need a return value. Use RemoteFunction only when a request-response call is genuinely required and yielding behavior is acceptable. Do not create remotes dynamically from arbitrary client arguments.

## Client/server module separation

- Client UI controllers run only on the client.
- Server domain services and persistence adapters remain in server-only containers.
- ReplicatedStorage modules are public to clients; keep them free of secrets and server-only code.
- Shared modules should contain pure types, schemas, immutable configuration or logic that is genuinely safe and meaningful on both sides.
- Requiring a ModuleScript on client and server yields separate module instances and separate mutable memory.

## Async state and race handling

Model async UI state explicitly, for example:

~~~luau
type LoadState<T> =
    { status: "idle" }
    | { status: "loading", requestId: number }
    | { status: "success", requestId: number, data: T }
    | { status: "error", requestId: number, message: string }
~~~

Use request IDs or cancellation tokens when a late response could overwrite a newer selection/query. Handle timeout, retry, empty and error states. Avoid yielding inside reactive computed functions or render paths; perform I/O in controllers/adapters and publish the resulting state.
