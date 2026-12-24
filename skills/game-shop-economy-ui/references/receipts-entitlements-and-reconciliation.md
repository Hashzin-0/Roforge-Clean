# Receipts, entitlements and reconciliation

A game needs one receipt architecture. MarketplaceService supports filtered BindReceiptHandler(Enum.ReceiptType.DeveloperProduct, handler, productIds). Otherwise route all Developer Products through the single established ProcessReceipt callback. Never assign ProcessReceipt from multiple feature scripts/kits.

- PurchaseId is durable receipt identity.
- Receipts can be delivered more than once and processed by different servers.
- Use DataStore:UpdateAsync or existing durable profile transaction protocol to atomically claim/record receipt and grant.
- If player/profile unavailable, grant cannot commit or persistence fails, return not-processed so Roblox can retry.
- Acknowledge only after durable grant or safe recognition of an already-granted receipt.
- Register handler early; unknown IDs must not be silently acknowledged.

UpdateAsync callbacks can retry. They must be deterministic, non-yielding and free of non-idempotent external side effects. If grant touches multiple stores, use project's transaction/journal/outbox protocol; a separate receipt marker and unrelated item grant are not automatically atomic.

For currency, prefer durable wallet transaction recording receipt identity and balance delta together. For inventory, call inventory domain's durable idempotent grant. Do not duplicate its persistence model.

Passes are not Developer Products: check UserOwnsGamePassAsync when access matters. Do not permanently trust a stale saved boolean if platform entitlement can change. Subscription benefits depend on current server status/period; API failure means unknown/retry.

After prompt close, transition to awaiting-confirmation, refresh authoritative receipt/ownership/subscription/wallet state, and show success only after confirmation. If player disconnects, reconcile on next join. Prompt finish event is only a UI signal.
