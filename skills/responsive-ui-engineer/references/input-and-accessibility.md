# Input adaptation and accessibility

## PreferredInput
Use UserInputService.PreferredInput to respond to the player's likely primary input. It can change at runtime when the player uses another connected input. Do not rely only on TouchEnabled/KeyboardEnabled/GamepadEnabled, which report capability rather than the currently preferred input.

## Input patterns
- Touch: no hover-only actions; visible controls, reachable positions, generous hit areas, no tiny adjacent controls, support scrolling/dragging intentionally.
- Keyboard/mouse: hover and pointer feedback, keyboard shortcuts where appropriate, clear focus/selection behavior.
- Gamepad: directional focus, GuiService.SelectedObject/selection navigation, visible focus state, button prompts and predictable navigation order.
- Hybrid: update prompts when PreferredInput changes without resetting application state.

Use Activated for button activation when it fits desired cross-input behavior. Avoid custom low-level input handling when standard GuiButton behavior is sufficient.

## Preferred text size
GuiService.PreferredTextSize exposes the player's text preference. Respect changes during the session.
- AutomaticSize and TextWrapped can allow text containers to expand.
- UITextSizeConstraint bounds TextScaled; do not set MinTextSize below 9.
- TextScaled does not respond to PreferredTextSize. Avoid it for ordinary on-screen text unless deliberately bounded and verified.
- Avoid AutomaticSize + TextScaled on the same text object unless tested.
- Check TextLabel.TextFits for clipped content in diagnostics, but do not assume it catches every layout problem.

## Contrast and comprehension
Maintain readable contrast against actual backgrounds. Do not rely on color alone to encode meaning. Provide text/icon labels for critical states. Test preferred transparency and text settings when UI uses translucent panels.

## Localization and variable content
Test long translated strings, player-generated names, numbers, currency, dates and empty content. Avoid fixed-height text rows where text may wrap. Reserve space for expansion and define truncation policy for noncritical metadata only.

## Reduced motion
Responsive UI should coexist with reduced-motion settings. Avoid introducing motion solely to signal a breakpoint; if layout transition animation is used, delegate choreography to UI Motion Engine and respect GuiService.ReducedMotionEnabled.
