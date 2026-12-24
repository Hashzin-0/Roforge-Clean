# Device testing fallback

Use this only when the live `rbx-device-simulator-lua` guide cannot be retrieved.

## Simulator invariants

- Use `StudioDeviceSimulatorService` from the Edit DataModel.
- Enumerate devices with `GetDeviceListAsync()` and inspect each with `GetDeviceInfoAsync(id)`.
- Match on `info.Name`; internal IDs are dynamic.
- Call `SetOrientationAsync()` before `SetDeviceAsync()` when setting both.
- Wait at least 0.2 seconds after every setter.
- Device setters fail in PlayServer, so configure the device before Play.
- `SetDeviceAsync()` clears resolution and DPI overrides, but scaling mode can persist.
- End with `StopSimulationAsync()`.

## Visual checklist

1. Off-screen or clipped UI.
2. Unintended overlap.
3. Truncated or unreadable text.
4. Required elements missing.
5. Touch targets smaller than roughly 44 by 44 pixels.
6. Horizontal layouts overflowing narrow screens.
7. Notch, home-indicator, top-bar, or TV-overscan conflicts.
8. Runtime errors in the Studio console.

Use Scale sizing and layout constraints when appropriate, preserve intentional aspect ratios, and validate proposed fixes in Play mode.
