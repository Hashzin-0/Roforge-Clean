# Example — Storefront catalog

    StarterGui
    └── ShopScreen (ScreenGui)
        └── Root
            ├── Header
            │   ├── Title
            │   └── WalletBalance
            ├── CategoryList
            ├── OfferGrid (ScrollingFrame)
            │   └── OfferCardTemplate
            │       ├── Icon
            │       ├── Title
            │       ├── Description
            │       ├── Price
            │       ├── OwnedLabel
            │       └── ActionButton
            ├── OfferDetails
            └── StatusRegion

    --!strict
    export type OfferView = {
        offerKey: string,
        title: string,
        description: string,
        iconAssetId: string?,
        category: string,
        productKind: "soft_currency" | "developer_product" | "game_pass" | "subscription",
        displayPrice: string?,
        priceCurrency: "Robux" | "Coins" | "Localized",
        availability: "ready" | "owned" | "unavailable" | "restricted" | "price_unknown",
        isRecurring: boolean,
        periodLabel: string?,
    }

Render price from current platform resolver or server-approved wallet catalog. Owned disables purchase. Unknown price disables checkout. Restricted shows only allowed alternative or neutral explanation. Never pass grantKey, receipt state, profile data or pricing authority into DTO. Use static thumbnails in large grids; delegate 3D inspection to 3D Item & Creature Viewer.
