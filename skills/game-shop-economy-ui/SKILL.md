---
name: game-shop-economy-ui
version: 1.0.0
description: Design trustworthy Roblox shop and economy interfaces for virtual currency, Developer Products, Game Passes, subscriptions, offers, receipts and transaction feedback.
license: MIT
compatibility: [Roblox Studio, Luau, MarketplaceService, PolicyService, existing durable profile/ledger services]
tags: [roblox, ui, shop, economy, monetization, developer-products, game-passes, subscriptions, receipts, pricing]
entrypoint: SKILL.md
references:
  - references/shop-domain-and-catalog.md
  - references/marketplace-primitives-and-pricing.md
  - references/receipts-entitlements-and-reconciliation.md
  - references/economy-policy-and-transaction-ui.md
  - references/testing-accessibility-and-assets.md
  - examples/README.md
  - examples/storefront-catalog.md
  - examples/soft-currency-checkout.md
  - examples/robux-product-purchase.md
  - checklist.md
  - SOURCES.md
  - evals/README.md
---
# Game Shop & Economy UI

## Mission

Design the player-facing Roblox shop and economy experience while preserving transaction integrity. Deliver UI specifications and implementation plans for catalog browsing, offer details, currency balances, pricing, purchase intent, native Roblox prompts, server-confirmed outcomes, receipts, entitlements, errors and recovery.

The shop is a presentation/orchestration layer over authoritative commerce and economy services. It is never the source of truth for prices, balances, ownership, eligibility, purchase success or reward grants.

## Activation

- Building/auditing a shop, storefront, premium store, currency top-up, offer carousel, product card, bundle page or purchase confirmation.
- UI for Developer Products, Game Passes, subscriptions or soft-currency purchases.
- Dynamic Robux prices, managed/regional pricing, discounts, owned states, eligibility, subscription terms and purchase status.
- Connecting shop UI to server purchase services, receipt handler, wallet/ledger or entitlement service.
- Fixing double prompts, duplicate grants, stale balances, false success, incorrect ownership labels or unresolved purchases.
- Paid-random-item, subscription or per-player policy restrictions.

## Specialist boundaries

- **Game Inventory Architect** owns item definitions, owned instances, capacity, collections, equipment and storage. This Skill owns offer/purchase flow; invoke both when an offer grants an inventory item.
- **Interactive UI Behavior** owns generic activation, focus and input semantics. This Skill defines commerce-specific transaction states.
- **Roblox UI Architecture** owns global module boundaries/navigation/layers.
- **Responsive UI Engineer** owns viewport adaptation and safe areas.
- **UI Motion Engine** owns motion choreography; this Skill emits semantic purchase state changes.
- **Gacha & Reward Systems** owns random reward mechanics, probability models, pity and reveal logic. This Skill only enforces shop disclosures and policy gates for paid random outcomes.
- **Character & Progression UI** owns progression/upgrade flows.
- **UI Reverse Engineering** owns screenshot/video reconstruction.

## Required workflow

1. Classify product: earned soft currency, Robux-funded currency, Developer Product, Game Pass, subscription, direct inventory item, paid random item or real-world commerce. Do not merge semantics.
2. Inspect existing catalog/config, wallet/ledger, profile owner, entitlement service, receipt handler, remotes, policy checks and UI conventions. Do not introduce a second wallet/profile manager/receipt callback.
3. Define each offer with stable offerKey, product type, display metadata, eligibility, authoritative price source, grant/entitlement mapping and availability.
4. Design shop entry, categories, offer list, details, appropriate confirmation, native prompt, pending, result/reconciliation, owned/disabled and retry states.
5. Define states before visuals: idle, loading, ready, prompting, awaiting-confirmation, processing, success, already-owned, insufficient-funds, unavailable, cancelled, failed and recovery-pending.
6. Client requests an offer by stable key/allowed product ID. Server resolves price, eligibility, ownership, wallet balance and grant rules. Client never submits trusted price, discount, reward contents or ownership claims.
7. Use correct platform API: Developer Products require receipt handling; passes use ownership checks; subscriptions use subscription APIs/status. Prompt closure is not a receipt.
8. Make grants durable/idempotent. Centralize Developer Product receipt handling keyed by PurchaseId/current receipt identity. Reuse the existing profile transaction protocol.
9. Apply PolicyService and odds disclosures for paid random outcomes. State subscription duration, recurring nature, price and benefits.
10. Reconcile after prompt close/disconnect from receipt, ownership, subscription or wallet truth. Never infer failure from a missing local callback.
11. Validate with deterministic evaluations and Studio purchase tests, persistence failure paths, reconnects, device input and restricted-policy cases.

## Architecture and safeguards

- Use MarketplaceService for native Robux prompts and metadata. Prefer GetProductInfoAsync over deprecated GetProductInfo where available.
- Prefer filtered MarketplaceService:BindReceiptHandler(Enum.ReceiptType.DeveloperProduct, handler, productIds) when supported and compatible with existing receipt owner. Otherwise integrate into the one ProcessReceipt dispatcher. Never overwrite another system's callback.
- Use PolicyService:GetPolicyInfoForPlayerAsync(player) for paid random items and relevant subscription/commerce/trading eligibility. Fail closed for restricted mechanics if policy cannot be established.
- Soft-currency checkout sends offerKey/requestId. Server resolves current cost and atomically validates/debits/grants through the existing economy service.
- Managed pricing is dynamic and user-specific. Never hardcode one global Robux price or reuse another player's price.
- Keep presentation DTOs separate from MarketplaceService dictionaries and profile internals.
- Never grant a Developer Product from PromptProductPurchaseFinished. Never grant a pass because its prompt closed; re-check ownership.
- Never debit from a client-submitted price or accept client balance as proof of funds.
- Never acknowledge receipt before durable grant or safe duplicate recognition. Never grant twice across redelivery/concurrent servers.
- Never fake scarcity, discounts or resettable countdowns. Never hide recurring terms or direct Roblox users to purchase elsewhere.
- Never expose paid random offers to restricted users or omit required odds disclosure. Avoid logging raw receipts, user IDs or unnecessary personal data.

## Deliverables

Product taxonomy/source-of-truth map; screen map/hierarchy; offer DTO and client/server contract; purchase state machine/recovery; price/owned/unavailable/restricted variants; Luau examples; test matrix; and asset provenance.

## Referências de design aprovadas

Consulte [curadoria visual](references/curated-references.md) e [manifesto estruturado](references/curated-references.json). Referências são documentação externa para estudo, não permissão para reutilização de terceiros nem evidência de resultados produzidos pela Skill.
