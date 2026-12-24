# Example — Shop and progression suite

## Intent
A game shop and character progression screen should look like one product, not two unrelated templates.

## Shared tokens
- base surface: graphite;
- raised surface: cool charcoal;
- primary accent: amber;
- text: near-white and muted gray;
- status: semantic success/warning/danger;
- numeric typography: aligned for prices, levels and XP.

## Shop composition
```text
ShopScreen
├── Header
├── CategoryTabs
├── OfferGrid
│   └── OfferCard × N
│       ├── ItemArt
│       ├── ItemName
│       ├── PriceAndCurrency
│       └── PurchaseButton
└── OfferDetails
```

## Progression composition
```text
CharacterScreen
├── CharacterIdentity
├── LevelAndXP
├── AttributeGrid
├── EquipmentSlots
└── UpgradeActions
```

## Cross-screen behavior
- The same item art frame, price label and primary button are reused.
- Returning from purchase confirmation preserves the selected offer.
- Server response determines whether currency and ownership change.
- On rejection, restore the previous balance and show a clear reason.
- A successful purchase emits one deduplicated notification.
