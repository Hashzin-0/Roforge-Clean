# Sources and research notes

Research date: 2026-12-08. Prefer the live Creator Hub/API reference when implementation begins because engine behavior and availability can change.

## Official Roblox documentation
1. [GuiButton API](https://create.roblox.com/docs/reference/engine/classes/GuiButton) — Activated, clickCount, SecondaryActivated and button-specific events.
2. [GuiObject API](https://create.roblox.com/docs/reference/engine/classes/GuiObject) — InputBegan/InputChanged/InputEnded, MouseEnter/Leave, Interactable, Selectable, selection links and InputSink.
3. [GuiService API](https://create.roblox.com/docs/reference/engine/classes/GuiService) — SelectedObject, GuiNavigationEnabled, AutoSelectGuiEnabled and selection operations.
4. [Input Action System](https://create.roblox.com/docs/input/input-action-system) — InputContext, InputAction, InputBinding, action types, context priority/sink, Pressed/Released/StateChanged and preferred binding display.
5. [ContextActionService API](https://create.roblox.com/docs/reference/engine/classes/ContextActionService) — legacy contextual binding stack and touch-button behavior; documentation recommends Input Action System for new cross-platform control maps.
6. [UI drag detectors](https://create.roblox.com/docs/ui/ui-drag-detectors) — UIDragDetector styles, bounds, constraints, custom drag functions and DragStart/DragContinue/DragEnd.
7. [Create interactive UI](https://create.roblox.com/docs/tutorials/use-case-tutorials/ui/interactive-ui) — official settings menu, stateful controller and UIDragDetector slider example.
8. [Input overview](https://create.roblox.com/docs/input) — supported hardware and cross-platform input principles.

## Roblox announcements and community knowledge
1. [Input Action System full release](https://devforum.roblox.com/t/full-release-input-action-system-ias-newly-converted-player-scripts/4678416/) — June 11, 2026; IAS provides hardware-agnostic actions, contexts and bindings.
2. [Input Action Manager full release](https://devforum.roblox.com/t/full-release-input-action-manager/4965021) — October 29, 2026; Studio authoring/auditing, cross-platform binding checks and live action debugging.
3. [UIDragDetectors released](https://devforum.roblox.com/t/introducing-uidragdetectors-released/3109263/1) — December 3, 2025 update confirms the feature is out of beta and fully released.
4. [Directional UI selection improvements](https://devforum.roblox.com/t/introducing-improvements-to-directional-ui-selection-on-gamepad/3864317) — August 6, 2025; analog thumbstick navigation, covered-element filtering, ancestor grouping and selection entry behavior.
5. [New Gamepad UI Selection APIs](https://devforum.roblox.com/t/new-gamepad-ui-selection-apis/1791278/) — selection groups, programmatic focus and directional selection APIs.

## Practical implementation references
- [Roblox creator-docs: UI drag detectors](https://github.com/Roblox/creator-docs/blob/main/content/en-us/ui/ui-drag-detectors.md) — source markdown for native UIDragDetector workflows and downloadable reference placefiles (TransparencySlider and GridDrag).
- [Roblox creator-docs: interactive UI tutorial](https://github.com/Roblox/creator-docs/blob/main/content/en-us/tutorials/use-case-tutorials/ui/interactive-ui.md) — stateful controller and slider-controller patterns.

## Libraries, plugins and assets
- No third-party interaction framework is required. Prefer native GuiButton, UIDragDetector, GuiService and Input Action System where their semantics fit.
- The built-in Input Action Manager is the first recommendation for authoring and auditing action contexts and device bindings in Studio; it is not a substitute for a control's own UI state model.
- The official UIDragDetector guide links downloadable .rbxm examples. Import them only after checking source, asset contents and applicable terms; this Skill does not redistribute those files.
- [InputPro community plugin](https://devforum.roblox.com/t/120-inputpro-a-free-input-mapper-for-roblox/4559331) is an optional third-party editor for IAS setup. It is not required when the built-in Input Action Manager meets the need. Verify publisher, compatibility, permissions and license before installation.
- Avoid generic executor-oriented UI kits as production architecture. A polished menu toolkit does not prove safe lifecycle, server authority, accessibility or cross-platform correctness.

## Verification status
The source URLs above were reachable during research. No external library, plugin, asset or script was downloaded, copied, installed or executed. Runtime behavior must be tested in Roblox Studio on the target engine version.
