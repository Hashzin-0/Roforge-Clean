# Example — Creature collection interface

## Intent
A creature-collection game needs connected inventory, selected-creature detail, team selection and reward result screens.

## Screen map
```mermaid
flowchart TD
  HUD --> Collection
  Collection --> CreatureDetails
  CreatureDetails --> TeamConfirm
  HUD --> RewardOverlay
  RewardOverlay --> CreatureDetails
```

## Shared system
- dark graphite surfaces;
- rarity colors paired with rarity text and icon;
- one display type scale for creature names and stats;
- same selected outline in inventory, team and detail views;
- consistent close/back behavior.

## Inventory hierarchy
```text
CollectionScreen
├── Header (title, capacity, close)
├── CategoryTabs
├── FilterRow
├── CreatureGrid
│   └── CreatureSlot × N
└── SelectedCreaturePane
    ├── CreatureName
    ├── RarityLabel
    ├── ElementLabel
    ├── StatRows
    └── EquipButton
```

## Detail and reward
The detail pane may host a ViewportFrame if the model must rotate or animate; consult 3D Interactive UI for camera/model lifecycle. A reward overlay is a screen-space layer and should not flatten the creature name, rarity or dynamic stats into a background image.

## Data boundary
The server owns creature ownership, stats, rarity outcome and equipped team. The client owns current selection, scroll position and presentation.
