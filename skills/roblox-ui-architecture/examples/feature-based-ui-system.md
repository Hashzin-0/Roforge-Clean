# Example: feature-based UI system

## Goal

Build a shop screen whose visual tree remains editable in Studio while behavior is owned by one feature module. The example focuses on boundaries, not on shop pricing or transaction logic.

## Explorer sketch

~~~text
ReplicatedStorage
└── Shared
    └── Contracts
        └── ShopContract (public request/result types only)
StarterGui
└── GameUI
    └── ShopScreen (ScreenGui)
        └── Root (Frame)
            ├── Header
            ├── ItemList
            └── CloseButton
StarterPlayer
└── StarterPlayerScripts
    └── Client
        ├── Bootstrap.client
        └── UI
            ├── Core
            │   └── UIManager
            └── Features
                └── Shop
                    ├── ShopViewAdapter
                    ├── ShopController
                    └── ShopClient
ServerScriptService
└── Domain
    └── ShopService
~~~

Bootstrap may be a LocalScript in StarterPlayerScripts or a Script with RunContext=Client in a supported location. Follow the project's existing convention. Client-only modules should not be placed in a shared container merely for convenience.

## Feature API

The bootstrap constructs dependencies explicitly:

~~~luau
local view = ShopViewAdapter.new(playerGui:WaitForChild("GameUI"):WaitForChild("ShopScreen"))
local shopClient = ShopClient.new(ReplicatedStorage:WaitForChild("Remotes"))
local shopController = ShopController.new({
    View = view,
    ShopClient = shopClient,
    UIManager = uiManager,
})

shopController:Init()
~~~

A controller API should be predictable:
- Init() binds the view and subscribes to approved read models.
- Open() asks UIManager to show the registered layer.
- Close() requests a navigation transition.
- Destroy() disconnects only resources it owns.

The ShopViewAdapter resolves named GuiObjects once and exposes methods such as SetItems, SetPending, SetError and a PurchaseRequested signal. It does not call RemoteEvents.

The ShopClient adapter owns the network contract and normalizes responses. It does not decide whether a player can buy an item.

The server ShopService owns price, eligibility, currency, ownership and transaction validation. Never expose that implementation to the client.

## Dependency flow

~~~text
Button.Activated
    ↓
ShopViewAdapter.PurchaseRequested(itemId)
    ↓
ShopController
    ↓
ShopClient.RequestPurchase(itemId)
    ↓
RemoteEvent / RemoteFunction contract
    ↓
Server ShopService (validate + authorize + transact)
    ↓
Authoritative result/read model
    ↓
ShopController → ShopViewAdapter.SetPending/SetError/SetItems
~~~

## Why this boundary

The feature controller can be tested with a controlled ShopClient port without a live economy. The real network adapter and server service still require integration tests. A fake port is a unit-test seam, not a replacement for production data or proof of server correctness.
