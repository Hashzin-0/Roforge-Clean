# Screen patterns, states and composition recipes

These are system-level patterns. For precise angular body/banner construction, defer to Anime Panels.

## HUD

Purpose: communicate only the information needed during active gameplay.

Suggested zones:
- top/side: objective, round/time or player identity;
- compact resource indicators: health/energy/currency only when relevant;
- bottom/side: abilities and input hints;
- quick navigation: only if it does not obscure the playfield.

Avoid persistent large menus, repeated full-screen alerts and decorative motion that competes with gameplay.

## Inventory

Structure:
- header with title and capacity/count;
- category tabs and optional search/filter;
- scrollable grid/list;
- selected item details;
- action zone with equip/use/inspect;
- empty/loading/error state.

Use stable item IDs and data-driven slot rendering. Selection should be communicated with outline, label/icon and focus state, not only color. Keep sorting/filtering state when returning from detail views if the product expects it.

## Character and progression

Separate identity, progression and attributes:
- portrait/model region;
- name, level and progression bar;
- core stats;
- equipment/ability sections;
- upgrade/skill tree actions.

Show whether a stat is base, modified or derived. Do not invent formulas or hide resource costs.

## Quests

Present objective, progress, reward and status in that order. Distinguish available, active, complete, claimable and expired. The server owns completion and claim eligibility.

## Shop

Show item, price, currency, purchase eligibility and result. Use confirmation for irreversible/high-cost purchases. Never fabricate countdowns, discounts or scarcity.

## Rewards and summon

A reveal screen may temporarily reduce information density to emphasize the result, then transition to an inspectable reward detail. Show probability and cost information when applicable. The server owns random outcomes and reward grants.

## Modal and overlay

Use one clear question, one primary action and a visible cancel/close path. Define:
- modal stack order;
- backdrop behavior;
- Escape/B behavior;
- focus trap/return behavior where supported;
- what happens if the underlying screen closes;
- request timeout and failure state.

Avoid nested modal chains. Prefer a single screen with progressive disclosure when possible.

## Notification queue

Group transient messages by urgency:
- critical blocking error;
- action result;
- reward/achievement;
- low-priority informational hint.

Set queue limits, deduplication keys and lifetime. Do not show repeated notifications for the same server event. Avoid stacking large popups over primary gameplay.

## Responsive transformations

Do not shrink a desktop screen uniformly. Define explicit transformations:
- desktop: side-by-side detail pane and grid;
- tablet: narrower detail pane or tabbed detail;
- phone: stacked sections, bottom sheet or full-screen feature view;
- console: focus-first navigation and larger target spacing.

Record the supported minimum viewport and test the actual layouts.
