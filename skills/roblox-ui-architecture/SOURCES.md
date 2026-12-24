# Sources and research notes

Research snapshot: 2026-12-08. Prefer current Creator Hub documentation and upstream project documentation over third-party summaries. Framework versions and maintenance status can change; re-check release, package registry, license and supported APIs before adopting a dependency.

## Official Roblox documentation

1. **Plant reference project — architecture and UI management** — https://create.roblox.com/docs/resources/plant-reference-project  
   Primary reference for project structure, entry points, service boundaries, imperative versus declarative UI, Layer/Component composition, UIHandler, HUD visibility and a navigation stack. Plant is an example architecture, not a mandatory template.
2. **ModuleScript** — https://create.roblox.com/docs/reference/engine/classes/ModuleScript  
   require() executes a ModuleScript once per Luau environment and caches its returned value. Use this deliberately for shared modules and true environment-local singletons; do not mistake it for dependency injection.
3. **Reuse code / ModuleScripts** — https://create.roblox.com/docs/scripting/module  
   Covers module reuse, cached references, client/server environment separation and patterns for encapsulating remote communication.
4. **Developer onboarding — data model and script locations** — https://create.roblox.com/docs/onboarding/developers  
   Explains StarterGui cloning, client/server script locations, ModuleScripts, RunContext and replication boundaries.
5. **Data model** — https://create.roblox.com/docs/projects/data-model  
   Documents service responsibilities and server-only containers.
6. **Client-server runtime** — https://create.roblox.com/docs/projects/client-server  
   Establishes the server-authoritative multiplayer model and the client runtime.
7. **User interface** — https://create.roblox.com/docs/ui  
   Describes ScreenGui and world-space UI containers, GuiObjects, layout and appearance primitives.
8. **ScreenGui** — https://create.roblox.com/docs/reference/engine/classes/ScreenGui  
   Documents PlayerGui parenting, StarterGui cloning, display order and safe-area-related properties.
9. **Securing the client-server boundary** — https://create.roblox.com/docs/scripting/security/client-server-boundary  
   Requires server-side validation of client-supplied data and consideration of rate limits for client-triggered operations.
10. **Access control and confidentiality** — https://create.roblox.com/docs/scripting/security/access-control  
    Anything replicated to a client can be extracted; keep server-only business logic and secrets in server-only containers.
11. **RemoteEvent** — https://create.roblox.com/docs/reference/engine/classes/RemoteEvent  
    Asynchronous one-way client/server communication. Use an event for notifications/commands that do not require a yielding response; define a typed, validated contract around it.

## Frameworks, libraries and tools

| Project | Verified information | Architectural use and caveat |
|---|---|---|
| [Fusion](https://github.com/dphfox/Fusion) | Upstream repository includes an MIT license. Current documentation describes state objects, computed values, observers, instance creation and cleanup scopes. | Declarative/reactive UI and state-to-instance binding. Scope owns resources; select a pinned release and follow its version-specific docs. |
| [Vide](https://github.com/centau/vide) | Upstream repository includes an MIT license; README describes a reactive, declarative, Luau-typecheckable UI library. | Fine-grained reactive UI. It is a renderer/reactivity tool, not a full game architecture or server authority layer. |
| [React Lua](https://github.com/jsdotlua/react-lua) | Community repository describes a translation of React 17.x into Lua and shows MIT license metadata. | Consider when React concepts, hooks and component composition fit the team. Confirm ReactRoblox renderer/package maturity and exact dependency licenses before production adoption. |
| [Charm](https://github.com/littensy/charm) | Upstream repository includes an MIT license and describes fine-grained signals, computed values, effects, cleanup and optional client/server sync packages. | State-management option, not a UI renderer. Avoid adding it when a few local controller fields are sufficient. |
| [UI-X](https://github.com/ShakAsante/ui-x) | Upstream repository includes an MIT license. README describes a Studio plugin that converts existing UI into reusable components and generates code for Fusion, Vide and Roact. | Useful workflow/inspiration for component extraction. README marks the Figma import/export feature as removed; do not advertise it as a Figma bridge. Verify plugin compatibility and current release before installation. |
| [Roact](https://github.com/Roblox/roact) | Official repository says deprecated and no longer maintained; README identifies Apache-2.0. | Legacy maintenance/migration only; do not choose it for a new system when its successor ecosystem is available. |
| [Knit](https://github.com/Sleitnick/Knit) | Repository is archived and states it is no longer maintained. | Historical Service/Controller architecture reference only. It is not a UI framework and should not be a new default dependency. |

## Community references

- **Create interactive UI**: https://create.roblox.com/docs/tutorials/use-case-tutorials/ui/interactive-ui — official tutorial showing controller modules for stateful UI objects.
- **UI-X repository**: https://github.com/ShakAsante/ui-x — component extraction and framework-aware code generation workflow.
- **React Lua docs**: https://jsdotlua.github.io/react-lua/ — component and renderer documentation; confirm version and renderer status.
- **Vide docs**: https://centau.github.io/vide/ — crash course and API guidance.
- **Fusion docs**: https://elttob.uk/Fusion/ — state objects, instance composition and lifecycle.

## Research decisions

- Use Plant as the strongest official end-to-end architecture example because it explains real project structure and trade-offs, not only a UI library API.
- Teach imperative and declarative strategies as alternatives with a valid hybrid option. The Studio-authored visual tree is a legitimate workflow, not technical debt by default.
- Treat Fusion, Vide and React Lua as alternative UI composition strategies. Do not mix them in one view tree without an explicit integration boundary and demonstrated need.
- Keep Charm categorized as state management, not as a renderer.
- Mark Roact and Knit as archived/deprecated; do not recommend them for new projects.
- No third-party source code, models, icons, fonts or visual assets were copied into this Skill. Links and short descriptions are for evaluation and attribution; follow each project's license if adopting it.
