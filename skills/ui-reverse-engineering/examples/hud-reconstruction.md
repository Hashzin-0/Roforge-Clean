# Example — HUD reconstruction

## Reference intake

Assume a supplied 1920×1080 PNG shows a top-left currency group, a top-center objective banner and a bottom-right action button. The source is a direct capture with no device bezel. The exact ScreenGui inset is unknown.

## Semantic decomposition

| Region | Parent | Observed geometry (px) | Evidence | Confidence |
|---|---|---:|---|---|
| Currency group | Screen | x=36, y=40, w=260, h=72 | visible bounds | high |
| Currency icon | Currency group | x=12, y=12, w=48, h=48 | visible bounds | high |
| Currency value | Currency group | x=72, y=14, w=170, h=44 | text bounds | high |
| Objective banner | Screen | x=650, y=32, w=620, h=90 | visible bounds | high |
| Action button | Screen | x=1660, y=910, w=210, h=120 | visible bounds | high |

These bounds are illustrative measurements for the example, not reusable constants.

## Candidate hierarchy

```text
StarterGui
└── HUDGui (ScreenGui)
    ├── CurrencyGroup (Frame)
    │   ├── CurrencyIcon (ImageLabel)
    │   └── CurrencyValue (TextLabel)
    ├── ObjectiveBanner (Frame or ImageLabel)
    │   ├── ObjectiveTitle (TextLabel)
    │   └── ObjectiveText (TextLabel)
    └── ActionButton (ImageButton or TextButton)
        └── ActionLabel (TextLabel)
```

The root is a reasonable candidate for an on-screen HUD, but confirm it in the source project if available. The objective banner may require a custom image if its silhouette is not a rounded rectangle.

## Geometry

For the currency icon inside its 260×72 parent:
- relative x = 12 / 260;
- relative y = 12 / 72;
- relative width = 48 / 260;
- relative height = 48 / 72.

Choose AnchorPoint deliberately. If the icon uses a top-left anchor, Position is its measured top-left coordinate. If it uses a centered anchor, Position is its measured center. Do not use the same formula for both.

## Build and verify

Build the group and text first, then banner art and action button. Compare at 1920×1080 and verify ScreenInsets in Studio. A second viewport is needed before claiming responsive behavior.
