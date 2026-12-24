# Example — Stats panel

## Intent

A wide player statistics dashboard with a blue title banner, dark angular body, avatar/character art on the left, personal metrics in the middle and an ability-use list on the right.

## Composition

- Main body: large dark polygon or chamfered plate with a strong black backing.
- Header: blue slanted banner, title left-aligned, separate close control.
- Character: portrait or ViewportFrame visually overlaps the left edge without covering metrics.
- Personal stats: one large headline metric and a grid of compact stat tiles.
- Ability usage: vertically stacked rows with icon, ability name, count and optional progress bar.
- Background: subdued game world or low-contrast graphic backdrop.

## Suggested hierarchy

```text
StatsScreen (ScreenGui)
└── StatsPanel (Frame, transparent)
    ├── BodyShadow (ImageLabel)
    ├── BodyShape (ImageLabel)
    ├── BodyTexture (ImageLabel)
    ├── HeaderShadow (ImageLabel)
    ├── HeaderShape (ImageLabel)
    ├── HeaderTitle (TextLabel)
    ├── CharacterDisplay (ViewportFrame / ImageLabel)
    ├── PersonalStats (Frame)
    │   ├── WinRateHero (Frame)
    │   ├── StatGrid (Frame)
    │   │   ├── UIGridLayout
    │   │   └── StatTile × N
    │   └── SectionLabel (TextLabel)
    ├── AbilityUsage (Frame)
    │   ├── UIListLayout
    │   └── AbilityRow × N
    └── CloseButton (ImageButton)
```

## Data and interaction contract

- Distinguish raw values, derived values and formatted display values.
- Keep units explicit where needed (seconds, percentage, distance, rounds).
- Avoid arbitrary precision or inconsistent abbreviations.
- Ability rows should have a stable ordering rule (usage count, recency or a game-defined order).
- If values are private or server-authoritative, retrieve them through the existing game data flow; do not fabricate stats in the UI layer.

## Responsive behavior

On smaller screens, switch from two columns to tabs or a vertical scroll layout. Character art may collapse to a smaller portrait. Preserve the primary stat and the ability names before decorative elements.

## Asset list to produce

- body and shadow silhouettes;
- blue header plate and optional highlight;
- low-contrast background texture;
- character portrait or approved ViewportFrame assets;
- ability icons.

Character art, logos and game-franchise assets require their own rights review.
