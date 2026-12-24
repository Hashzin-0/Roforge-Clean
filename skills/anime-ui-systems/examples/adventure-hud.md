# Example — Anime adventure HUD

## Intent
An action-adventure game needs a glanceable HUD without covering the center of the playfield.

## Visual direction
Graphite surfaces, one cyan accent, restrained angled tabs, compact numeric typography and minimal glow. The HUD shares colors and type roles with feature screens but uses less decoration.

## Layout contract
```text
GameUI
└── HUDLayer
    ├── PlayerStatus
    │   ├── AvatarIcon
    │   ├── PlayerName
    │   └── LevelLabel
    ├── VitalBars
    │   ├── HealthBar
    │   └── EnergyBar
    ├── Objective
    │   ├── ObjectiveTitle
    │   └── ObjectiveProgress
    ├── CurrencySummary
    └── QuickActions
```

## States
- normal gameplay;
- low health warning (icon + label + color);
- objective updated;
- action unavailable;
- loading/reconnect.

## Responsive behavior
Desktop keeps status and objective in separate corners. Phone reduces secondary labels and moves quick actions to thumb-accessible edges. Console uses explicit focus order and input hints.

## Authority
The HUD displays replicated/authorized player state. It never writes health, currency or objective completion.
