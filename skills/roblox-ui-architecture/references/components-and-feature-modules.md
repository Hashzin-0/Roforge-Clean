# Components and feature modules

## Component contract

A reusable component should expose a small, stable interface: explicit inputs/props; callbacks/events for user intent; optional controlled state or documented internal state; ownership of its own connections and child Instances; a teardown method or framework scope; and no knowledge of unrelated feature internals.

Examples: PrimaryButton, ItemCard, CurrencyValue, SearchField, TabBar, ConfirmDialog.

Avoid generic components with dozens of booleans. Prefer a few coherent variants and composition. Keep styling tokens and common visual primitives centralized only when reused.

## Feature modules

A feature owns its view/template, controller/presenter, local state and adapter contract. Shared components do not own feature business logic.

Example layout for a medium-to-large Studio-first project:

~~~text
ReplicatedStorage
└── Shared
    ├── Contracts
    │   └── ShopContract
    └── UI
        └── Tokens
StarterGui
└── GameUI
    ├── HUD
    ├── Menus
    └── Components
StarterPlayer
└── StarterPlayerScripts
    └── Client
        ├── Bootstrap.client (or Script with RunContext=Client)
        ├── UI
        │   ├── Core
        │   │   ├── UIManager
        │   │   ├── LayerRegistry
        │   │   └── NavigationStack
        │   ├── Components
        │   └── Features
        │       ├── Shop
        │       │   ├── ShopController
        │       │   ├── ShopPresenter
        │       │   ├── ShopViewAdapter
        │       │   └── ShopState
        │       └── Settings
        │           ├── SettingsController
        │           └── SettingsViewAdapter
        └── Adapters
            └── ShopClient
ServerScriptService
└── Domain
    └── ShopService
~~~

This is illustrative, not a required folder tree. For a small project, combine ShopPresenter and ShopController, or use fewer folders. Do not create a folder for every one-file abstraction.

### Placement rules

- StarterGui: visual ScreenGui templates cloned to each player's PlayerGui.
- PlayerGui: runtime UI instances for that player; runtime controllers should bind to the actual current PlayerGui.
- StarterPlayerScripts: client entry points and client-only modules copied into the player's runtime.
- ReplicatedStorage: only modules, assets and contracts that both client and server genuinely need; anything here is visible to clients.
- ServerScriptService / ServerStorage: server-only logic and private assets.
- Shared contracts must not contain secrets or privileged implementation.

If using Rojo, map these conceptual locations to the project's existing project-file convention. Do not invent a Rojo structure for a Studio-only project.

## Controller and view responsibilities

- View/template: visual tree, references, layout and accessibility.
- View adapter: safely resolves named instances and exposes typed operations; validates required children once at bind time.
- Controller/presenter: subscribes to state and user intent, coordinates transitions, invokes ports.
- Component: owns its local interaction and children.
- UIManager: global route/layer policy only.

Do not use fragile WaitForChild chains scattered throughout every feature. Resolve required references in one adapter, define timeout/error behavior for optional descendants, and surface a clear initialization error if a required template is malformed.

## Dependency injection

Prefer explicit constructor/init dependencies:

~~~luau
local ShopController = {}

function ShopController.new(dependencies)
    assert(dependencies.View ~= nil, "ShopController requires View")
    assert(dependencies.ShopClient ~= nil, "ShopController requires ShopClient")

    local self = {
        _view = dependencies.View,
        _shopClient = dependencies.ShopClient,
        _connections = {},
    }

    return setmetatable(self, { __index = ShopController })
end

function ShopController:Start()
    -- Connect view intent and render the current read model.
end

function ShopController:Destroy()
    for _, connection in self._connections do
        connection:Disconnect()
    end
    table.clear(self._connections)
end

return ShopController
~~~

This is a contract pattern, not a complete implementation. Add types and a connection cleanup abstraction appropriate to the project. Do not add a DI container for a few explicit dependencies.

## Naming and ownership

Name modules by role and feature (ShopController, ShopViewAdapter, ShopClient) rather than vague names (Manager2, Handler, Utils). One module may expose several cohesive functions; avoid fragmentation where navigation requires opening many tiny files.
