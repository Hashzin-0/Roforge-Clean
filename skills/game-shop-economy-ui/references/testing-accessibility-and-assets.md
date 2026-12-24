# Testing, accessibility, analytics and assets

Test soft-currency success/insufficient funds/client price tampering/replayed request; Developer Product success, duplicate/concurrent receipt, player offline/profile delayed/DataStore failure; pass owned/API error; subscription active/inactive/API error; managed price differences; paid random restricted; long odds list; mobile/gamepad/keyboard; repeated shop open/close. Inject catalog/API failure, PolicyService timeout, receipt handler conflict, profile load delay, UpdateAsync failure, disconnect between prompt/grant and price changes.

Expected results: one debit/one grant, no grant on insufficient funds, replay returns same result, duplicate receipt grants once, unresolved receipt retries, no false success, ownership/status is server-derived, policy restrictions enforced.

Support touch, gamepad, keyboard, focus restoration, text scaling, contrast and reduced-motion fallback. No information only through color/animation/hover. Track aggregate events only when useful; avoid raw receipts, user IDs and unnecessary personal data. Analytics is never transaction authority.

## Libraries/assets/inspiration

- [NevermoreEngine](https://github.com/Quenty/NevermoreEngine) is MIT-licensed and documents GameConfig, GameProductService, GameProductServiceClient and GameProductDataService. Study service split; optional because broader Nevermore/ServiceBag patterns are expected.
- [Kenney UI Pack](https://kenney.nl/assets/ui-pack): 430+ UI pieces, CC0; commercial use/no attribution. Recheck downloaded license.
- [Kenney Game Icons](https://kenney.nl/assets/game-icons): CC0; recheck source license before redistribution.
- [Creator Store Game UI Icon Pack](https://create.roblox.com/store/asset/120805418386773/Game-UI-Icon-Pack-25-Icons-Free) is listed free, but full redistribution/license terms not verified; inspiration only.
- [DevForum shop UI feedback](https://devforum.roblox.com/t/how-could-i-improve-my-shop-ui/3806479) is critique, not canonical template.
- [DevForum shop GUI tutorial/plugin](https://devforum.roblox.com/t/tutorial-how-to-make-roblox-shop-gui-scripting-design-free-plugin/4159627) is a discovery lead only; source/license/security not audited.

Free download does not mean redistributable. Verify exact asset license and record creator/source/license/retrieval date/modifications/redistribution status.
