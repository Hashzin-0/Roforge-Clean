# Accessibility and localization device checks

Use only the checks relevant to the experience and current Roblox capabilities. Verify platform-specific APIs and behavior with `$roblox-docs`.

## Visual and layout

- Text remains readable at supported viewport sizes and user-configured scaling.
- Contrast is sufficient for the actual background and state; do not rely on nominal colors alone.
- Color is never the only carrier of rarity, danger, selection, success, or failure.
- Focus/selection, disabled, pressed, hover, and error states remain distinguishable.
- Safe areas, notches, top bar, orientation, and large text do not hide critical actions.
- Effects remain understandable with reduced motion, camera shake, flashes, or particles disabled/reduced where the design requires an option.

## Input and navigation

- Every required action is reachable with each targeted input method.
- Focus order is predictable and visible for gamepad/keyboard navigation.
- Input-method switching updates prompts without losing focus or trapping the player.
- Touch targets are reachable and do not overlap gestures/system edges.
- Hold, repeated, simultaneous, or precision inputs have an appropriate alternative when required by the design.

## Audio and multimodal cues

- Critical audio information has a visual or haptic-equivalent cue where needed.
- Dialogue/instructional audio has captions/subtitles when required by the product design.
- Separate audio categories and subtitle controls are exposed only if the game claims to support them; test actual persistence and effect.
- Important UI feedback is not audio-only.

## Localization

- Dynamic player-facing text uses the project's localization source rather than baked image text.
- Variable substitution preserves meaning and does not expose raw format tokens.
- Representative long strings, multi-line strings, large numerals, and missing translations do not clip or overlap.
- Font coverage and fallback are checked for supported locales.
- Text direction, date/number formatting, pluralization, and input assumptions are verified only for locales the project supports.
- Translator context exists for ambiguous short labels and variables.

## Evidence matrix

| Device/viewport | Input | Locale/text stress | Accessibility setting | Observed result | Evidence | Status |
| --- | --- | --- | --- | --- | --- | --- |

Use `PASS`, `FAIL`, `BLOCKED`, and `NOT TESTED`. Visual screenshots cannot prove keyboard/gamepad reachability, persistence, audio alternatives, or localization correctness by themselves.
