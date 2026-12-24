# Input routing and contexts

## Choose the correct layer
| Need | Preferred primitive |
|---|---|
| Activate a visible button | GuiButton.Activated |
| Secondary/long-press activation matching native behavior | GuiButton.SecondaryActivated |
| Drag a 2D GuiObject, slider handle or spinner | UIDragDetector |
| Navigate selectable UI with gamepad | GuiService and GuiObject selection properties |
| Bind named actions to keyboard, gamepad and touch across contexts | Input Action System |
| Legacy contextual binding or narrow compatibility case | ContextActionService |
| Global gesture not represented by a native control | UserInputService with explicit routing and cleanup |

Do not subscribe to UserInputService globally for every button. Prefer the most local native signal that expresses the intent.

## Input Action System
The fully released Input Action System separates:
- InputContext: related actions that can be enabled/disabled and prioritized;
- InputAction: semantic action independent of a specific hardware button;
- InputBinding: device-specific key/button/touch binding.

Action types include Bool, Direction1D, Direction2D, Direction3D and ViewportPosition. Bool actions expose Pressed and Released; StateChanged is available for all action types. PreferredBinding can inform custom binding hints. InputActionLabel can display a binding when supported by the target Studio/runtime version.

Use contexts to prevent conflicts between gameplay and menu actions. A menu context may become active while the gameplay context is disabled or deprioritized. Set Priority and Sink deliberately: consuming input can prevent lower-priority contexts from seeing it. Do not globally sink keys without considering Roblox reserved controls and other systems.

The Input Action Manager in Studio provides a visual matrix to author contexts/actions/bindings, identify missing platform bindings and duplicate mappings, and inspect action state in play mode. It is a setup/audit tool, not a replacement for local UI state logic.

## ContextActionService
ContextActionService remains relevant in legacy projects and for specific contextual actions. It behaves as a priority/stack of bindings, supports optional generated touch buttons and must be used client-side. Current documentation directs new cross-platform control mapping toward Input Action System. Avoid mixing IAS and ContextActionService bindings for the same semantic action unless precedence and migration are explicit.

## Global input rules
- Inspect gameProcessedEvent and input state before handling global input.
- Do not process the same physical input in both a local GuiButton handler and global UserInputService handler.
- Track the initiating InputObject for multi-step gestures; do not merge simultaneous touches or pointers.
- Handle cancellation and focus/window changes.
- Unbind actions and disable contexts when the owning UI mode ends.
- Never assume one physical device capability implies the player's current preferred input.
