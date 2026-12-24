# Async feedback and optimistic UI

## Request state
Use a typed state such as:

    type RequestState<T> =
        { status: "idle" }
        | { status: "pending", requestId: number }
        | { status: "success", requestId: number, value: T }
        | { status: "error", requestId: number, message: string }
        | { status: "cancelled", requestId: number }

The exact representation depends on the project. The invariant is that every response belongs to a request and cannot silently replace a newer state.

## Pending behavior
Before a yielding call or remote request, record request identity, apply duplicate/re-entry policy, show pending feedback if needed, keep unrelated controls interactive and define timeout/recovery. After completion, verify the view still exists and the request is current. Ignore stale results after a newer request, view close, respawn or controller destruction.

## Optimistic updates
Use optimistic presentation only when the operation is reversible and the UI can reconcile with an authoritative response. Preserve the previous value for rollback. Do not optimistically display confirmed currency deduction, item ownership, purchase completion, reward grant or trade completion unless explicitly marked provisional.

For irreversible or valuable actions, prefer pending feedback followed by authoritative result.

## Idempotency and duplicate requests
Client-side button disabling is a UX measure, not a security boundary. If a request can be delivered more than once, the server/domain layer must use the appropriate idempotency key, transaction record or duplicate detection. The interaction layer may generate a request ID for correlation, but it does not define server idempotency.

## Failure states
Distinguish validation failure, permission denial, insufficient resources, rate limiting, timeout, network failure and cancellation where the domain provides those outcomes. Provide safe retry only for operations whose contract supports it. Never display raw stack traces, internal remote errors or sensitive server details.
