# Libraries, tools and inspiration

## High-value references

### Official reference project
- [Roblox Plant Reference Project](https://create.roblox.com/docs/resources/plant-reference-project): real project architecture, entry points, Layer/Component pattern, UIHandler stack, imperative UI trade-offs and cleanup. Best starting point for a Studio-first architecture.

### Reactive UI
- [Fusion](https://github.com/dphfox/Fusion) — MIT; state objects, computed values, observers, declarative instance creation and scopes.
- [Vide](https://github.com/centau/vide) — MIT; reactive, declarative and Luau-typecheckable UI.
- [React Lua](https://github.com/jsdotlua/react-lua) — React 17.x translation to Lua; verify ReactRoblox renderer/package maturity and dependency licensing before adoption.

### State management
- [Charm](https://github.com/littensy/charm) — MIT; fine-grained signals, computed state, effects and cleanup. Optional store, not a UI renderer or domain service.

### Studio component extraction
- [UI-X](https://github.com/ShakAsante/ui-x) — MIT; Studio plugin for extracting existing UI into reusable components and generating code for Fusion, Vide and Roact. README currently marks Figma import/export as removed; verify plugin release and compatibility.

### Legacy references
- [Roact](https://github.com/Roblox/roact) — archived/deprecated upstream; Apache-2.0. Use to understand/migrate old projects, not as the default for new ones.
- [Knit](https://github.com/Sleitnick/Knit) — archived; service/controller/networking architecture reference only, not a UI framework.

## Practical tool workflow

1. Use Roblox Studio Explorer and script search to map actual dependencies.
2. Use Script Analysis and Luau strict typing to catch invalid contracts.
3. Use the Device Emulator for integration checks when input/viewport changes the UI behavior; responsive specifics are delegated to the responsive specialist.
4. Use Roblox Studio multi-client testing for replication and server-authority boundaries.
5. Use a source-controlled project format (e.g. Rojo) only if the team already uses or intentionally adopts it.
6. Use GitHub/DevForum to inspect project activity, release history, issues and real usage; do not treat stars as proof of quality.
7. For external plugins, inspect publisher, permissions, source, release notes, privacy and license before installing.

## Selection cautions

- Do not add a framework solely because it is popular.
- Do not use a reactive store as a substitute for a UI layer manager.
- Do not use a service/controller framework as a substitute for domain boundaries or server validation.
- Do not copy framework code or assets into a project without checking the exact license and dependency notices.
- No visual assets are required to implement architecture. UI artwork and icon packs belong to the design implementation, not this Skill.
