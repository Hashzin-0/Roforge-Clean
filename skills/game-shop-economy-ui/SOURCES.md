# Sources and research provenance

Research snapshot: **2026-12-08**. Creator Hub is normative for platform APIs and monetization policies. Community sources are secondary.

## Official Roblox documentation

| Topic | Source |
|---|---|
| MarketplaceService | https://create.roblox.com/docs/reference/engine/classes/MarketplaceService |
| Developer Products | https://create.roblox.com/docs/production/monetization/developer-products |
| Passes | https://create.roblox.com/docs/production/monetization/passes |
| Subscriptions | https://create.roblox.com/docs/production/monetization/subscriptions |
| Monetization | https://create.roblox.com/docs/production/monetization |
| Paid random items | https://create.roblox.com/docs/production/monetization/paid-random-items |
| PolicyService | https://create.roblox.com/docs/reference/engine/classes/PolicyService |
| Regional pricing | https://create.roblox.com/docs/production/monetization/regional-pricing |
| Price optimization | https://create.roblox.com/docs/production/monetization/price-optimization |
| Creator Store | https://create.roblox.com/docs/production/creator-store |

## API/policy facts captured

- Current MarketplaceService reference lists GetProductInfoAsync, BindReceiptHandler, prompts, subscription APIs and ProcessReceipt. GetProductInfo is marked deprecated.
- Official BindReceiptHandler sample uses UpdateAsync keyed by PurchaseId, returns NotProcessedYet if player/data is unavailable and resolves only after durable grant.
- PromptProductPurchaseFinished is not proof of Developer Product fulfillment; Roblox directs creators to receipt handling.
- Passes are one-time purchases; Developer Products are repeatable. Pass ownership and subscription status have distinct APIs.
- Paid random item rules include indirect purchases using Robux-bought currency. All possible outcomes and numerical odds must be disclosed before spending; PolicyService provides per-player restrictions.
- Managed pricing requires dynamic UI prices. Subscription offers must communicate duration, recurring terms, price and benefits.

## Community/open-source research

- Quenty / NevermoreEngine: https://github.com/Quenty/NevermoreEngine — MIT-licensed Roblox module ecosystem with GameConfig, GameProductService, GameProductServiceClient and GameProductDataService. Optional reference; broader Nevermore/ServiceBag patterns are expected.
- GameProductServiceClient: https://quenty.github.io/NevermoreEngine/api/GameProductServiceClient/
- GameProductDataService: https://quenty.github.io/NevermoreEngine/api/GameProductDataService/
- GameConfig: https://quenty.github.io/NevermoreEngine/api/GameConfig/
- Roblox Staff — Player Data and Purchasing Systems: https://devforum.roblox.com/t/implementing-player-data-and-purchasing-systems/2839941
- DevForum — ProcessReceipt vs prompt finish: https://devforum.roblox.com/t/what-excatly-is-processreceipt-and-whats-the-difference-from-promptproductpurchasefinished/2462225
- DevForum — Shop UI critique: https://devforum.roblox.com/t/how-could-i-improve-my-shop-ui/3806479
- DevForum — Shop GUI tutorial/plugin: https://devforum.roblox.com/t/tutorial-how-to-make-roblox-shop-gui-scripting-design-free-plugin/4159627 — discovery lead only; source/license/security not audited.

## Visual assets

- Kenney UI Pack: https://kenney.nl/assets/ui-pack — 430+ UI elements, CC0. Commercial use and no attribution required; recheck downloaded license.
- Kenney Game Icons: https://kenney.nl/assets/game-icons — CC0; recheck source license before redistribution.
- Creator Store Game UI Icon Pack: https://create.roblox.com/store/asset/120805418386773/Game-UI-Icon-Pack-25-Icons-Free — listed free; full redistribution/license terms not verified, inspiration only.

Free download does not mean redistributable. No package/library/asset was installed or copied into Roforge. Recheck APIs against target Studio version.
