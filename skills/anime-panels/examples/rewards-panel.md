# Example — Rewards panel

## Intent

A centered reward popup with an orange title ribbon, irregular charcoal body, compact reward slots, two larger claim cards and a prominent close control.

## Composition

- Body: wide polygon with clipped corners and slight asymmetry.
- Header: orange trapezoid with dark offset backing, black title text and subtle halftone patch.
- Rear accents: small orange fins extending from the left and lower-right body edges.
- Texture: low-opacity halftone concentrated near the lower-left and header edge.
- Content: five square reward slots, followed by two larger claim cards with blue and violet outlines.
- Actions: separate Claim buttons with high contrast and explicit claimed/disabled states.
- Close: circular red control anchored to the top-right, outside the content grid.

## Suggested hierarchy

```text
RewardsScreen (ScreenGui)
└── RewardsPanel (Frame, transparent)
    ├── BodyShadow (ImageLabel)
    ├── BodyAccentLeft (ImageLabel)
    ├── BodyAccentBottom (ImageLabel)
    ├── BodyShape (ImageLabel)
    ├── BodyHalftone (ImageLabel)
    ├── HeaderShadow (ImageLabel)
    ├── HeaderShape (ImageLabel)
    ├── HeaderDots (ImageLabel)
    ├── HeaderTitle (TextLabel)
    ├── RewardSlots (Frame)
    │   └── UIGridLayout
    │   └── RewardSlot × 5
    ├── ClaimCardLeft (Frame)
    │   ├── CardOutline (ImageLabel)
    │   ├── RewardIcon (ImageLabel)
    │   └── ClaimButton (TextButton)
    ├── ClaimCardRight (Frame)
    │   ├── CardOutline (ImageLabel)
    │   ├── RewardIcon (ImageLabel)
    │   └── ClaimButton (TextButton)
    └── CloseButton (ImageButton)
```

## Data and interaction contract

- Each slot receives item icon, quantity, rarity and state from the game UI model.
- Claim buttons send a request to the server; they do not grant rewards locally.
- Server response updates the state to claimed, unavailable or error.
- Disable repeated claim requests while one is pending.
- Keep claim state text/icon visible; don't communicate state only through outline color.

## Responsive behavior

At narrow widths, reduce the number of visible slots per row or use horizontal scrolling. Keep both Claim actions reachable and do not shrink text below a readable size. Reposition the close control only if it still remains visually associated with the panel.

## Asset list to produce

- body silhouette PNG with alpha;
- body shadow PNG;
- left/bottom accent shapes;
- orange header silhouette PNG;
- halftone texture mask;
- blue and violet card-outline assets;
- reward icons supplied by the game's item registry.

All artwork should be original or separately licensed. Do not copy the reference screenshot or GFXComet assets.
