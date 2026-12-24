# Anime UI Systems — QA checklist

## Scope and architecture
- [ ] Scope is a connected screen system, not one panel only.
- [ ] Gameplay loop, screen inventory and navigation graph are documented.
- [ ] Every screen has one purpose and a defined entry/exit route.
- [ ] Modal stack and back/close behavior are deterministic.

## Visual system
- [ ] Art direction is explicitly chosen.
- [ ] Semantic color, type, spacing, shape and depth tokens are documented.
- [ ] HUD, feature screens and overlays share identity but have appropriate density.
- [ ] Primary action and critical information are immediately legible.
- [ ] State differences do not rely on color alone.
- [ ] Character art and decoration do not obstruct controls or information.

## Roblox implementation
- [ ] ScreenGui/PlayerGui lifecycle is appropriate.
- [ ] Frames, labels, images and buttons have correct responsibilities.
- [ ] Layout objects do not unintentionally override manual geometry.
- [ ] ZIndex, clipping and safe area are deliberate.
- [ ] Dynamic values remain editable instances.
- [ ] Only verified classes/properties are claimed as supported.

## Input and accessibility
- [ ] Mouse, touch, keyboard and gamepad behavior is specified as relevant.
- [ ] Focus/selection is visible and returns to the invoking control.
- [ ] Text and targets remain readable/usable on supported viewports.
- [ ] Reduced-motion alternative exists for important animated feedback.
- [ ] Long/localized strings are tested.

## Data, security and lifecycle
- [ ] Client display state is separate from server-authoritative data.
- [ ] Purchases/rewards/ownership/progression are validated on the server.
- [ ] Duplicate requests, timeouts and error feedback are handled.
- [ ] Events, tweens and temporary UI are cleaned up on close/respawn.

## Assets and delivery
- [ ] Each third-party asset has creator, URL, ID, license and terms recorded.
- [ ] Paid resources are not described as free.
- [ ] Unknown licenses are not treated as commercial-use permission.
- [ ] Browser preview limitations are stated.
- [ ] Roblox Studio/client test status is reported accurately.
