# Example — stylized shop card

## Visual target

A reference shows a repeated card with an irregular dark panel, colored rarity border, item illustration, title, price and purchase button. The image does not reveal whether the border is an ImageLabel, multiple Frames or a custom component.

## Evidence and mapping

| Layer | Candidate | Reason |
|---|---|---|
| Card root | Frame | Owns grouping and child coordinate space |
| Irregular panel silhouette | ImageLabel | Native Frame/UICorner cannot create arbitrary polygon cuts |
| Rarity accent | UIStroke or image layer | UIStroke only if border is a supported simple outline |
| Item illustration | ImageLabel | Visual asset, preserve aspect ratio |
| Item title | TextLabel | Editable/localizable |
| Price | TextLabel | Dynamic value |
| Currency icon | ImageLabel | Reusable authorized asset |
| Purchase action | TextButton/ImageButton | Must remain interactive |

## Candidate hierarchy

```text
ShopCard (Frame)
├── CardArt (ImageLabel)
├── RarityBorder (ImageLabel or UIStroke)
├── ItemImage (ImageLabel)
├── ItemName (TextLabel)
├── PriceGroup (Frame)
│   ├── CurrencyIcon (ImageLabel)
│   └── PriceText (TextLabel)
└── PurchaseButton (ImageButton)
    └── ButtonText (TextLabel)
```

Use one card component with data for item name, art key, rarity, price and availability. Do not duplicate the hierarchy for every item.

## Asset strategy

Use an authorized custom panel asset for the irregular silhouette and item art. Keep text and button semantics native. If the panel can be stretched, evaluate nine-slice; ensure corner details remain inside protected slice regions. Record source and license for every image.

## Unverified behavior

The reference does not prove hover, pressed, selected or sold-out states. Propose them as design states and mark them as new behavior rather than original behavior.
