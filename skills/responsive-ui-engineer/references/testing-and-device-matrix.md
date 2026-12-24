# Testing strategy and device matrix

## Studio tools
- Device Emulator: choose actual device/resolution rather than trusting Studio viewport aspect ratio.
- Controller Emulator: test gamepad focus, prompts and navigation.
- Test menu: run client/server tests and observe real PlayerGui behavior.
- Test exact resolutions around custom StyleQuery thresholds and inspect parent AbsoluteSize.

## Minimum matrix
| Class | Orientation | Input | Important checks |
|---|---|---|---|
| Small phone | Portrait | Touch | Safe area, text wrapping, reachable controls, one-column composition |
| Small phone | Landscape | Touch | HUD collision, short vertical space, control placement |
| Large phone | Portrait | Touch | Reflow threshold, expanded content, scrolling |
| Tablet | Portrait | Touch | Grid columns, sidebar collapse, touch targets |
| Tablet | Landscape | Touch/Gamepad | Split layout, focus, safe area |
| Laptop | Landscape | Keyboard/mouse | Sidebar, tooltips, hover, compact spacing |
| Desktop ultrawide | Landscape | Keyboard/mouse | Max content width, whitespace, anchored HUD |
| Console/TV | Landscape | Gamepad | Large readable text, focus, distance legibility |

This is a coverage template, not a claim that every device class is supported. Tailor it to the experience's target audience.

## Boundary tests
For every custom threshold, test below/at/above MinSize/MaxSize and around AspectRatioRange edges. Check whether multiple queries activate simultaneously and whether style precedence is clear.

## Content tests
- longest localized text;
- empty/loading/error states;
- maximum inventory/list item count;
- player names and custom strings;
- text preference Medium, Large, Larger and Largest;
- UI at respawn/rejoin and after orientation/viewport changes.

## Audit signals
Look for overflow, clipping, offscreen elements, overlapping controls, tiny text/hit targets, missing scroll access, content hidden behind top bar/notch, too many columns, excessive empty space and inaccessible gamepad focus.

## Evidence record
Record Studio version, device preset/resolution, orientation, PreferredInput, PreferredTextSize, ScreenInsets and screenshots/observations. Separate tested results from assumed coverage.
