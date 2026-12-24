# System architecture and screen mapping

## 1. Start with the gameplay loop

A UI system should expose the actions players repeatedly perform, not merely mirror the game's feature list. Map the loop:

`enter game → understand status → choose action → perform gameplay → receive feedback/reward → manage progression → return to gameplay`

Place persistent information in the HUD only when it is needed frequently. Put detailed management into feature screens. Put confirmations and one-off outcomes into overlays.

## 2. Screen inventory template

| Screen group | Purpose | Typical content | Lifecycle |
|---|---|---|---|
| HUD | Keep critical gameplay state visible | health, objective, currency, quick actions | persistent during gameplay |
| Navigation | Move between major features | inventory, character, quests, shop | persistent or contextual |
| Feature screen | Complete a focused task | item grid, stats, quest list | replaces screen or overlays gameplay |
| Detail view | Inspect one selected entity | portrait, rarity, attributes, actions | nested in feature screen or modal |
| Modal | Resolve a decision | confirmation, claim result, warning | modal stack |
| Notification | Report transient event | reward, error, achievement | queued and time-bounded |
| Onboarding | Teach unfamiliar interaction | short step, highlight, next action | first-use/contextual |

Do not create every category by default. Include only features supported by the game.

## 3. Navigation model

Choose one primary model:
- **Feature hub:** a main menu opens feature screens from a common hub.
- **Persistent navigation:** a compact bar/rail remains available during gameplay.
- **Contextual navigation:** controls appear near the relevant gameplay state.
- **Hybrid:** persistent shortcuts plus contextual detail screens.

Define:
- one canonical route/state for each screen;
- back/close behavior;
- whether selection persists when switching tabs;
- whether modal dismissal returns focus to the invoking control;
- behavior when a screen becomes invalid because the underlying entity disappears.

Avoid a screen opening another screen that opens a third without a predictable back stack. For modal flows, define topmost modal ownership and whether Escape/B closes it.

## 4. State model

Represent screen state explicitly, for example:

`Closed | Opening | Open | Busy | Closing | Error`

Data state is separate:

`Loading | Empty | Ready | Failed`

Selection state is separate:

`None | Selected(entityId) | MultiSelected(ids)`

Do not collapse all of these into one boolean. Define transitions and cancellation rules. Disable duplicate activation while a non-idempotent request is pending.

## 5. Client/server boundary

The client owns presentation, local input, selection and transient animation. The server owns currency, ownership, inventory, rewards, progression, purchase validation, cooldowns and random outcomes.

A recommended request lifecycle:
1. Client validates only enough to provide immediate feedback.
2. Client sends a bounded request with stable entity/action identifiers.
3. Server validates player, ownership, eligibility, distance, price, cooldown and current state.
4. Server performs the mutation once and returns a result.
5. Client updates from the authoritative response.
6. On failure, client restores the prior display and explains the result.

Never trust a client-supplied price, reward amount, rarity result or ownership flag.

## 6. Screen graph

Keep a graph in the design spec. Example:

```mermaid
flowchart TD
  HUD --> Inventory
  HUD --> Character
  HUD --> Quests
  HUD --> Shop
  Inventory --> ItemDetails
  ItemDetails --> EquipConfirm
  Shop --> PurchaseConfirm
  Quests --> QuestDetails
  QuestDetails --> RewardResult
  RewardResult --> HUD
```

Each edge should name its trigger and return behavior in the implementation spec.

## 7. Scaling and modular ownership

Use one owner per concern:
- Theme/tokens: visual constants and theme resolution.
- Components: reusable button/card/tab/slot composition.
- Screens: composition and screen-specific view state.
- Navigation controller: active route, back stack and overlay policy.
- Data adapters: convert trusted game state to display models.
- Interaction controllers: invoke remotes and handle responses.
- Asset registry: IDs, source, creator and license.
- Accessibility controller: focus order, selection and reduced-motion preferences.

Avoid a single monolithic LocalScript that creates every screen, owns all data and handles all remotes. Keep the structure aligned with the existing codebase rather than imposing this sample architecture blindly.
