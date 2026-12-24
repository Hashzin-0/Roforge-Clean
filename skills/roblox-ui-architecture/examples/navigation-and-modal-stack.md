# Example: navigation and modal stack

## Policy

- HUD layers may be enabled persistently.
- A blocking menu suppresses selected HUD layers.
- Menu routes use a last-in-first-out stack.
- Modals have a separate topmost priority and consume input while open.
- Toasts may render above menus but do not consume navigation focus.

## State model

~~~luau
type RouteEntry = {
    key: string,
    params: {[string]: unknown}?,
}

type NavigationState = {
    stack: {RouteEntry},
    modalStack: {RouteEntry},
}
~~~

In production, replace broad params with a route-keyed discriminated union. Route entries should hold stable IDs and serializable parameters, not GuiObject references or mutable domain records.

## Transition rules

| Command | Rule |
|---|---|
| Open | Push route; apply explicit duplicate policy |
| Replace | Replace top route without growing history |
| Back | Close top modal first; otherwise pop menu if allowed |
| Close(routeKey) | Remove only the matching entry; recompute visible top |
| Reset | Clear route history and establish a known root |
| HUD enabled | Visible only when no blocking layer suppresses it |

## Pseudocode

~~~luau
local function getTop(stack)
    return stack[#stack]
end

local function back(state)
    if #state.modalStack > 0 then
        table.remove(state.modalStack, #state.modalStack)
        return state
    end

    if #state.stack > 1 then
        table.remove(state.stack, #state.stack)
    end

    return state
end
~~~

The UIManager derives visibility from state; features do not directly hide one another's ScreenGuis. Transition updates should be atomic so a route is not briefly visible alongside a stale route.

## Cases to test

1. Open Shop → open Settings → Back returns to Shop.
2. Open confirmation modal → Back closes modal before the menu.
3. Replace Shop with Settings → Back does not restore Shop.
4. Open an already active route twice → behavior follows documented dedupe/push policy.
5. Close a non-top route → top route remains correct.
6. Close all blocking menus → intended HUD layers return.
