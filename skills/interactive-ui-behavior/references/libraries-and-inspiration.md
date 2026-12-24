# Libraries, tools and inspiration

## First-party primitives and tools
- GuiButton.Activated and SecondaryActivated: first choice for ordinary button activation.
- GuiObject.Interactable, Selectable and directional selection properties: native availability and focus behavior.
- GuiService: selected object and native navigation state.
- UIDragDetector: built-in 2D drag manipulation, sliders, spinners, constraints and custom drag styles.
- Input Action System: named hardware-agnostic actions and contextual bindings.
- Input Action Manager: Studio authoring/auditing interface for contexts, actions and device bindings.
- ContextActionService: legacy/contextual binding stack; prefer IAS for new cross-platform action maps.

## Official examples
The Creator Hub interactive UI tutorial includes a stateful object controller, a slider controller backed by UIDragDetector and a settings-menu flow. Adapt it to the actual project's architecture rather than copying blindly.

The UIDragDetector guide links reference placefiles for a transparency slider and a grid drag interaction. Inspect hierarchy, properties, source and compatibility before importing.

## Third-party tools
InputPro is a community plugin for editing Input Action System bindings. It is optional: use the built-in Input Action Manager first. Before installing any plugin, inspect publisher, source, release history, permissions, scripts, license and compatibility. Do not add a framework to solve a button callback.

No external runtime package is required. If a project already uses Fusion, Vide, React Lua or another reactive framework, implement interaction state through its existing state primitives and cleanup model.

## Evaluation standard
Evaluate any library/plugin for supported input modalities, focus behavior, event semantics, cancellation, lifecycle, server authority, dependency health, license, source provenance, Studio compatibility and reproducible examples. Stars and screenshots are not proof of production suitability.
