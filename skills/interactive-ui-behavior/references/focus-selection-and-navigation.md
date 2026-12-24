# Focus, selection and navigation

## Native gamepad selection
GuiObject.Selectable determines whether a GuiObject can be selected by gamepad navigation. GuiService.SelectedObject is the currently focused object. NextSelectionUp/Down/Left/Right can explicitly connect navigation nodes; when unset, the engine's directional selection algorithm may choose a target.

SelectionOrder influences initial selection order when using GuiService:Select or auto-selection; it does not define directional movement. GuiService.AutoSelectGuiEnabled and GuiNavigationEnabled control parts of native selection behavior. Avoid deprecated selection APIs.

## Focus lifecycle
When opening a view:
1. Wait until the target GuiObject exists, is visible and can be selected.
2. Set or request a sensible initial selection.
3. Keep the selected object inside the active view/modal.
4. Prevent covered controls from receiving unintended focus according to the layer policy.

When closing a view:
1. Decide whether focus returns to the opener, parent view or safe fallback.
2. Clear or redirect selection before destroying the selected object.
3. Restore the previous input context/navigation mode if this view changed them.

A selected object can become nil when hidden, off-screen or destroyed. Do not assume focus remains valid across page changes or PlayerGui replacement.

## Navigation topology
For a small stable menu, native automatic directional selection is usually sufficient. Use explicit NextSelection links when layout is irregular or navigation traps the player. For grids, compute neighbor links from actual visible/selectable items and update them when the collection changes.

Do not hardcode links to controls that may be removed or hidden. Ensure all reachable controls have a route back and modal focus cannot leak into covered UI.

## Keyboard and pointer
Do not assume gamepad selection and mouse hover are the same state. Preserve keyboard activation and focus feedback where supported. Pointer entry should not silently override a gamepad-focused state unless the product intentionally changes input mode.

## Current engine behavior
Roblox announced improvements to directional gamepad selection including analog thumbstick selection, covered-element filtering, ancestor grouping and more logical selection entry. Re-test the target experience before adding custom navigation code.
