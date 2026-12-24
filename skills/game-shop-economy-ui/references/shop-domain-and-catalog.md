# Shop domain and offer catalog

A shop card is a projection of an offer contract. Keep stable offerKey separate from Roblox platform IDs and internal grant IDs.

| Field | Meaning | Authority |
|---|---|---|
| offerKey | Stable UI request key | Server catalog |
| productKind | soft-currency, developer-product, pass, subscription, direct-item, paid-random | Server catalog |
| platformProductId | Roblox product/pass ID | Server config |
| title/description/icon | Approved merchandising metadata | Catalog |
| displayPrice | Current display representation | Platform API or wallet catalog |
| priceSource | Robux, local or soft currency | Server/platform |
| availability | on-sale, hidden, scheduled, restricted, unavailable | Server/policy |
| grantKey | Server-only benefit mapping | Server catalog |
| ownedState | One-time entitlement state | Entitlement service |
| expiresAt | Real expiry, if any | Server schedule |

Do not serialize grant functions, ModuleScript paths, arbitrary asset IDs or executable config into the client catalog. Send display DTOs and stable keys only.

Taxonomy: soft-currency offer uses server wallet; Developer Product is repeatable Robux purchase fulfilled by receipt; Game Pass is one-time entitlement; subscription is recurring; direct soft-currency item grant belongs to Game Inventory Architect; paid random item is funded directly/indirectly by Robux and requires policy/disclosure; commerce product is real-world purchase through Roblox commerce eligibility.

Catalog lifecycle: load one versioned server catalog; validate unique keys/IDs; resolve platform metadata separately; filter by sale state, ownership, policy and platform; return safe DTO; refresh on shop open/transaction completion. Use deterministic sorting and do not imply best value without comparable disclosed quantities.
