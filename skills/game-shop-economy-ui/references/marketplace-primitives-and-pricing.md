# Marketplace primitives and pricing

Current MarketplaceService reference lists GetProductInfoAsync, GetDeveloperProductsAsync, PromptProductPurchase, PromptGamePassPurchase, subscription APIs, BindReceiptHandler and ProcessReceipt. Legacy GetProductInfo is marked deprecated. Confirm availability in target Studio runtime. Protect yielding metadata/ownership calls; treat failure as unknown, not not-owned.

- **Developer Products:** repeatable purchases such as currency packs/consumables. Prompt with PromptProductPurchase; grant through receipt handling. PromptProductPurchaseFinished is not fulfillment authority.
- **Game Passes:** one-time privileges. Use PromptGamePassPurchase and UserOwnsGamePassAsync. PromptGamePassPurchaseFinished can trigger refresh but is not entitlement source.
- **Subscriptions:** recurring benefits. Use subscription product info and GetUserSubscriptionStatusAsync on server. Handle status changes and re-check on join/shop refresh. Show price and period together.
- **Prices:** use GetProductInfoAsync(productId, Enum.InfoType.Product) for Developer Products and Enum.InfoType.GamePass for passes. Managed pricing can vary by user; fetch dynamically. GetSubscriptionProductInfoAsync provides localized price/period under documented context restrictions.

| Concern | Authority |
|---|---|
| Developer Product prompt | MarketplaceService |
| Developer Product fulfillment | BindReceiptHandler or one ProcessReceipt dispatcher |
| Pass entitlement | UserOwnsGamePassAsync |
| Subscription entitlement | Server subscription status API |
| Soft-currency purchase | Existing server wallet/economy service |
| Random odds/eligibility | Server reward system + PolicyService |

Never create a custom Robux checkout or charge Robux by changing a UI label.
