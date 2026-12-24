# Libraries, assets and inspiration

## InventoryMaker — inspect before adoption
InventoryMaker is a MIT-licensed Roblox inventory framework with separate client/frontend and server/backend modules. Its README advertises containers, drag-and-drop, swapping, stack/split, hotbar/keybinds, context menus, hover prompts, custom filters, search and sorting.

Use it as a feature/interaction reference. Before adopting code, inspect:
- current release and API stability;
- server/client authority and remote validation;
- persistence/session integration;
- lifecycle cleanup and exploit resistance;
- UI customization, mobile/gamepad behavior and performance;
- MIT copyright/notice retention.

Repository: https://github.com/Asiandayboy/InventoryMaker
Documentation: https://inventorymaker.vercel.app/
DevForum: https://devforum.roblox.com/t/inventorymaker-a-module-to-help-you-create-your-own-inventory-system/3619173/29

## ProfileStore — persistence candidate
ProfileStore is an optional DataStore wrapper with player-profile caching, autosave and session locking. It is Apache-2.0. Its README describes it as player-data-oriented and explicitly excludes global state/leaderboards. Do not copy its module into a project without reading current docs and license. Do not add a second lock layer.

Repository: https://github.com/MadStudioRoblox/ProfileStore
Documentation: https://madstudioroblox.github.io/ProfileStore/

## Free visual assets
- [Kenney UI Pack](https://kenney.nl/assets/ui-pack) — original page states CC0; useful for generic buttons, panels and controls.
- [Kenney Game Icons](https://kenney.nl/assets/game-icons) — original page states CC0; useful for generic UI symbols, not unique creature illustrations.
- [Roblox Creator Store](https://create.roblox.com/store) — discover icons, images, models and meshes. A free listing is not a security review: inspect scripts, creator provenance, dependencies and terms.

The asset pipeline should record asset name, creator, exact URL, downloaded version, license file, attribution requirements and date checked. Avoid uploading external assets to the Roforge repository; keep source links and license notes unless redistribution is explicitly permitted.

## Art direction notes
For creature/egg collection games, generic icon packs are suitable for controls and categories only. Species portraits, egg art, rarity frames and creature models should have a consistent original art direction and individual asset provenance. A future 3D viewer specialist owns model framing/rendering; this Skill only defines the selected owned ID and data contract.
