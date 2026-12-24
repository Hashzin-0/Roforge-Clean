# Panel recipes and reusable compositions

These recipes describe common content structures. They are not prebuilt assets and do not imply that the current Roforge renderer supports every property.

## 1. Rewards panel

**Visual signature:** orange or gold slanted header, charcoal polygon body, five compact reward slots, two or more bordered reward/claim cards, high-contrast Claim CTA, separate close control.

Suggested hierarchy:
```text
PanelRoot
├── ShadowPlate
├── AccentTabs
├── BodyShape
├── BodyHalftone
├── HeaderShadow
├── HeaderShape
├── HeaderTitle ("Rewards")
├── RewardStrip
│   └── RewardSlot × N
│       ├── SlotBackground
│       ├── RewardIcon
│       ├── Quantity
│       └── StateOverlay
├── ClaimCards
│   └── ClaimCard × N
│       ├── CardBorder
│       ├── RewardPreview
│       └── ClaimButton
└── CloseButton
```

States: available, claimed, locked, claim-pending, claim-error. The server must validate eligibility and award the reward; the client only requests and displays the result.

## 2. Stats panel

**Visual signature:** blue/cyan header, large primary stats field, secondary list or ability column, strong numerical typography, character/avatar art offset to one side.

Suggested hierarchy:
```text
PanelRoot
├── BodyShape
├── HeaderGroup
├── CharacterViewportOrPortrait
├── MainStats
│   ├── PrimaryMetric
│   └── StatTile × N
├── AbilityList
│   └── AbilityRow × N
└── CloseButton
```

Use consistent units and number alignment. Distinguish base values, modifiers and derived values. Do not invent metric formulas.

## 3. Inventory panel

**Visual signature:** angular body with a dense but ordered item grid, category tabs, selection outline, details pane and action area.

Suggested hierarchy:
```text
PanelRoot
├── BodyShape
├── HeaderGroup
├── CategoryTabs
├── SearchAndFilters
├── InventoryScroll
│   └── ItemGrid
│       └── ItemSlot × N
└── SelectedItemDetails
    ├── ItemName
    ├── Rarity
    ├── Stats
    └── Equip / Use / Sell actions
```

Use scrolling or paging rather than shrinking all slots until they become unreadable. Selection must be communicated by more than color alone.

## 4. Shop panel

**Visual signature:** strong header, offer categories, item cards, price/currency hierarchy, selected offer details and purchase CTA.

Keep price, currency, purchase outcome and eligibility explicit. The server must own purchase validation and grant behavior. Avoid misleading scarcity, false timers or fake discounts.

## 5. Quest panel

**Visual signature:** red, orange or faction accent; angular mission rows; concise objective; progress bar; reward strip; action/claim area.

Show objective, current progress, target and reward. Distinguish active, complete, claimable and expired states. Progress and completion must come from trusted game state.

## 6. Summon / gacha panel

**Visual signature:** layered banner or stage, featured character art, rarity framing, summon buttons, cost and probability/pity information.

Show cost and odds clearly. If paid random items are involved, review Roblox policies and applicable legal requirements; the skill does not authorize hiding odds or using misleading probability presentation. Server controls the random result.

## 7. Settings panel

**Visual signature:** less decorative density than Rewards or Summon; angular outer body, clear sections, rows, toggles, sliders and reset/confirm actions.

Prioritize scanability and keyboard/gamepad navigation. Keep controls consistent and avoid using decorative polygon images as the control itself.

## Shared recipe rules

- The banner, body and content area are independent layers.
- Keep repeated components consistent and data-driven.
- Keep close control outside the content layout.
- Use a stable internal grid even if the outer silhouette is asymmetric.
- Never bake dynamic values into images.
- Document states and server/client responsibilities before wiring gameplay.
