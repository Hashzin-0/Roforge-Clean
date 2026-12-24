# UI layers, navigation and routing

## Separate layer registration from screen implementation

A **layer** is a top-level UI surface or presentation group, such as persistent HUD, primary menu, inventory/shop/settings screen, modal/dialog, notification/toast or loading/onboarding overlay.

A **component** is a reusable visual unit inside a layer. Do not make every button a layer, and do not turn every screen into one giant component.

## Layer registry contract

A layer registration should declare:
- stable key/name;
- category (HUD, Menu, Modal, Overlay, Toast) only if the category changes policy;
- root Instance or mount/unmount adapter;
- initial enabled state;
- visibility and input policy;
- lifecycle hooks (onShow, onHide, destroy) if required;
- navigation metadata such as whether it can be reopened or stacked.

The registry validates duplicate keys and owns registration lifetime. A feature module registers/unregisters its layer; the manager does not reach into the feature's internal child tree.

## Navigation policy

Choose and document one model:

| Model | Behavior | Appropriate use |
|---|---|---|
| Single active view | Opening a screen replaces the current screen | Simple settings pages or kiosk flows |
| Stack | New screen covers prior screen; Back/Close reveals previous | Nested menus with navigation history |
| Modal stack | Modal dialogs layer over current view with explicit priority | Confirmations, prompts and blocking dialogs |
| Tabs | Several peer views share a parent; switching preserves or resets tab state by policy | Inventory categories or settings sections |
| State machine | Only allowed transitions can occur | Multi-step onboarding, purchase confirmation or wizard |

A stack entry should contain stable route key plus only parameters needed to reconstruct the view. Avoid storing arbitrary Instance references or mutable domain objects in navigation history.

Define open(route, params), close(route?), back(), replace(route, params) and reset(route, params?) with explicit semantics. Handle duplicate opens intentionally: deduplicate, push another instance or update parameters. Do not let accidental repeated input create unbounded duplicate screens.

## HUD and menu coexistence

A policy inspired by Roblox's official Plant reference project:
- enabled HUD layers are visible while no blocking menu/modal is active;
- opening a menu may suppress selected HUD layers;
- closing the top menu reveals the prior menu or HUD state;
- overlays/toasts may remain visible above menus if their priority allows it.

Do not hardcode "all HUD hidden whenever any screen opens" if some HUD elements must remain. Use explicit layer policy or visibility groups.

## Input ownership

Only the top interactive route/modal should consume navigation actions such as Back, Cancel or Escape. Lower layers should not continue receiving input when covered. On close, restore the intended focus/input context.

Avoid relying exclusively on hover. Define gamepad/controller focus and touch activation when those input modes are supported. Detailed responsive and input-device adaptation belongs to Responsive UI Engineer.

## Modal behavior

Specify blocking versus non-blocking; whether background input is disabled; close by Escape/B button, backdrop or explicit button; confirmation/cancel semantics; whether opening a second modal is allowed; and focus restoration/cleanup.

A purchase or destructive confirmation is a UI interaction only; server authorization and final transaction outcome remain elsewhere.
