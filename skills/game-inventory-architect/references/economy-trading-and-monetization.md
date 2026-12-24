# Economy, trading and monetization

## Economy boundaries
Treat currency and items as one economy ledger. A buy/sell/upgrade action should use a server-owned price table and a validated operation ID. Check player state, shop access, unlocks, stock, currency and capacity before commit. Apply debit and item grant together in the authoritative profile mutation where possible.

Never trust:
- price or discount sent by the client;
- a client claim that payment completed;
- a client-supplied item rarity, quantity or reward;
- an animation, sound or prompt closing as proof of purchase.

## Developer products
Use the current documented server receipt-processing path: ProcessReceipt or BindReceiptHandler where appropriate. Use PurchaseId as the unique receipt identity and store a processed marker with the grant. The handler should return a processed decision only after the benefit is safely granted. Account for repeated/concurrent callback invocation and unresolved receipts. Keep receipt handling centralized and test with Roblox's supported purchase test workflow.

Game passes and ownership checks have different semantics from repeatable developer products. Do not generalize receipt processing to every MarketplaceService purchase type.

## Trading
Trading is optional and should not be added merely because an inventory exists. If required:
- define tradeable item categories and binding restrictions;
- use explicit offer revisions and both participants' confirmations;
- revalidate ownership, capacity and item state immediately before commit;
- lock profiles in deterministic order;
- use durable transaction IDs and a recovery journal/coordinator;
- make retries return the same transaction outcome;
- handle disconnect, timeout, server crash, partial persistence and stale confirmations;
- reconcile pending transfers at join or server recovery.

Two independent player profile saves do not form an atomic transaction. Do not claim atomic trading without a durable protocol that can recover a one-sided write. MemoryStore can help coordinate short-lived cross-server state but is not by itself a durable transaction journal.

## Auction houses
MemoryStoreSortedMap can provide a temporary cross-server ordered listing index with TTL and server-side update semantics. The durable item ownership and settlement must remain in a durable store with recovery. Define expiry, stale listing cleanup, bid ordering, escrow/lock and settlement idempotency. Avoid storing a second canonical copy of item ownership in the listing map.
