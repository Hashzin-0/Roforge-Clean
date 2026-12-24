# Economy, policy and transaction UI

Shop displays wallet and submits intent. Economy service owns currency creation, debit, credit, pricing, affordability and ledger history. Inventory service owns purchased item instance/storage.

Client request contains stable offerKey, unique requestId and optional bounded quantity. It must not contain price, discount, total, balance, rarity, grant payload or claimed purchase result.

Server flow: validate player/offer/request/rate limit; resolve price from server catalog; check availability/eligibility/quantity/ownership/capacity; check funds; commit debit and grant through one durable transaction; return typed outcome; publish authoritative balance/ownership.

A purchase must not debit without grant or grant without debit. Use existing profile transaction, durable transaction record or recoverable saga. Client requestId makes retries idempotent but does not replace server validation. Do not use SetAsync after separate balance read as concurrency-safe purchase.

Paid random item includes indirect payment: Robux can buy gems/tickets/keys/currency later spent on random generator. Before payment show every possible final outcome and actual numerical probability; displayed probabilities must sum to exactly 100% subject to documented rounding. Expose accessible details before purchase if list cannot fit; update odds for unique outcomes; disclose paid luck modifiers and updated probabilities. A rarity-band summary does not replace itemized outcomes. Gacha & Reward Systems owns the reward model; this Skill enforces the shop disclosure/policy gate.

Call PolicyService:GetPolicyInfoForPlayerAsync(player): ArePaidRandomItemsRestricted blocks paid random generators funded directly/indirectly by Robux; IsPaidItemTradingAllowed controls paid-item trading; subscription/commerce eligibility fields apply to those products. If policy lookup fails, restricted mechanics fail closed. Do not infer policy from locale, IP, age guesses or client fields. Restricted users need compliant alternative (free path, predetermined disclosed sequence, direct known-outcome purchase, hide/remove or neutral block).

Commerce state machine: loading, ready, owned, prompting, awaiting-confirmation, processing, success, cancelled, insufficient-funds, unavailable, failed and recovery-pending. Never transition to success from local prompt finish alone. Use request IDs, one in-flight intent per offer/player, safe response DTOs and server idempotency. Never send receipt payloads, DataStore errors or profile objects to client.

Managed pricing is dynamic/user-specific. Never hardcode Robux price or reuse another user's price. Do not fake discounts, scarcity or resettable countdowns. Show subscription name, localized price, billing period, renewal, benefits and eligibility. Do not direct Roblox users to purchase elsewhere.
