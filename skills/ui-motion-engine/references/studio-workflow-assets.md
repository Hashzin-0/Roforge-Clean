# Studio workflow, tools and asset provenance

## Native Studio workflow

1. Build the actual GuiObject hierarchy.
2. Set stable initial and target properties in Properties.
3. Use Script Editor to implement TweenInfo/TweenService transitions.
4. Test with Play and device emulation; test input and cancellation, not only the ideal path.
5. Keep reusable motion tokens in a ModuleScript when multiple screens share them.
6. Use Attributes or a documented configuration module only when they improve authoring; avoid building a generic animation DSL for a small UI.
7. Keep motion scripts local to presentation; keep gameplay decisions on the server.

## Studio plugins surfaced in research

- UI Motion Studio (Creator Store asset ID 120107849653080; creator @Otron_TV): listing describes selecting a UI element, capturing START/GOAL states, previewing timing/easing and generating TweenService code. Treat as an optional authoring aid. The listing did not establish an open-source license; do not bundle, redistribute or make it a required dependency.
- Tween Studio (DevForum resource thread, September 2026): describes a similar capture/preview/code-generation workflow for GuiObjects and other instances. Verify current availability, creator, permissions and license before use.

A plugin can accelerate authoring, but generated code still needs review for property conflicts, cancellation, reduced motion, lifecycle and responsive behavior.

## Free audio assets for motion feedback

- Kenney Interface Sounds: 100 interface sounds; the official asset page lists Creative Commons CC0. Suitable for optional clicks, toggles, confirmation and error cues. Official page: https://kenney.nl/assets/interface-sounds.
- Kenney UI Audio: an additional free UI audio pack; verify the current license file included in the downloaded pack before redistribution or shipping.
- Audio is supplementary. Never make a sound the only signal that an action completed.

Do not download or commit asset binaries as part of this Skill. Record source, asset name, license, attribution and retrieval date in the consuming game's own asset registry. Roblox uploaded audio may still be subject to Roblox moderation, ownership and asset-permission rules.

## Visual reference and inspiration

Use motion references to study timing curves and spacing, anticipation/follow-through, transition origin and spatial continuity, reward reveal hierarchy, subtle press/hover/focus feedback, and consistent movement grammar across menus.

Do not copy a game's branded UI, icons, sounds or exact sequence. Build original choreography for the project's own design language.
