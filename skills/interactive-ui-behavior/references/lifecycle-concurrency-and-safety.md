# Lifecycle, concurrency and safety

## Resource ownership
Each interaction controller owns the resources it creates: RBXScriptConnections; InputAction/context state it changes; ContextActionService bindings it adds; delayed tasks/repeat loops/gesture state; temporary GuiObjects and PlayerGui/Character references; pending callbacks and request tokens.

Destroy/Disconnect must be idempotent. Calling it twice should not throw or re-enable a stale context.

## Re-entry and duplicate connections
A common cause of double activation is connecting the same signal every time a menu opens. Choose one lifecycle:
- bind once for a persistent view and gate by visibility/state;
- bind on mount and disconnect on unmount;
- use a controller object with one explicit Start/Destroy pair.

Do not mix these policies for the same control.

## Cancellation
Cancel active gestures when the initiating input is released outside the expected region, cancelled or replaced; UI is hidden/destroyed/covered by a blocking modal; owning input context is disabled; player respawns or PlayerGui is replaced; or a newer action supersedes the old action.

For async requests, use request IDs or cancellation tokens. View cancellation does not necessarily cancel a server operation already accepted; it only prevents stale UI updates. The server operation still needs transaction and idempotency semantics.

## Concurrency policy
Choose one per action: reject while pending; coalesce identical requests; queue in order; allow parallel requests with independent IDs; or cancel previous request when superseded. Do not choose parallel behavior accidentally. Serialize stateful writes or use version checks to avoid out-of-order responses.

## Trust boundary
Client checks improve usability but cannot authorize protected actions. The server validates player identity, action permissions, target identity, range, costs, cooldowns and payload size. Do not trust client-supplied prices, reward values, ownership claims, paths or arbitrary module names.

Never execute scripts supplied with models, uploaded files or external Skills as part of UI setup or validation.
