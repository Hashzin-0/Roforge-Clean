# Reactive player list example

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Daniel P H Fox (Elttob). Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/docs/examples/cookbook/player-list.md).

[[00 Start Here/Home|Voltar ao índice]]

This shows how to use Fusion's Roblox API to create a simple, dynamically
updating player list.

-----

## Overview

```lua
local Players = game:GetService("Players")

local Fusion = -- initialise Fusion here however you please!
local scoped = Fusion.scoped
local Children = Fusion.Children
type UsedAs<T> = Fusion.UsedAs<T>

local function PlayerList(
	scope: Fusion.Scope,
	props: {
		Players: UsedAs<{Player}>
	}
): Fusion.Child
	return scope:New "Frame" {
		Name = "PlayerList",

		Position = UDim2.fromScale(1, 0),
		AnchorPoint = Vector2.new(1, 0),
		Size = UDim2.fromOffset(300, 0),
		AutomaticSize = "Y",

		BackgroundTransparency = 0.5,
		BackgroundColor3 = Color3.new(0, 0, 0),

		[Children] = {
			scope:New "UICorner" {
				CornerRadius = UDim.new(0, 8)
			},
			scope:New "UIListLayout" {
				SortOrder = "Name",
				FillDirection = "Vertical"
			},

			scope:ForValues(props.Players, function(use, scope, player)
				return scope:New "TextLabel" {
					Name = "PlayerListRow: " .. player.DisplayName,

					Size = UDim2.new(1, 0, 0, 25),
					BackgroundTransparency = 1,

					Text = player.DisplayName,
					TextColor3 = Color3.new(1, 1, 1),
					Font = Enum.Font.GothamMedium,
					TextSize = 16,
					TextXAlignment = "Right",
					TextTruncate = "AtEnd",

					[Children] = scope:New "UIPadding" {
						PaddingLeft = UDim.new(0, 10),
						PaddingRight = UDim.new(0, 10)
					}
				}
			end)
		}
	}
end

-- Don't forget to pass this to `doCleanup` if you disable the script.
local scope = scoped(Fusion, {
	PlayerList = PlayerList
})

local players = scope:Value(Players:GetPlayers())
local function updatePlayers()
	players:set(Players:GetPlayers())
end
table.insert(scope, {
	Players.PlayerAdded:Connect(updatePlayers),
	Players.PlayerRemoving:Connect(updatePlayers)
})

local gui = scope:New "ScreenGui" {
	Name = "PlayerListGui",
	Parent = Players.LocalPlayer:FindFirstChildOfClass("PlayerGui"),

	[Children] = scope:PlayerList {
		Players = players
	}
}
```

-----

## Explanation

The `PlayerList` component is designed to be simple and self-contained. The only
thing it needs is a `Players` list - it handles everything else, including its
position, size, appearance and behaviour.

```lua
local function PlayerList(
	scope: Fusion.Scope,
	props: {
		Players: UsedAs<{Player}>
	}
): Fusion.Child
```

After creating a vertically expanding Frame with some style and layout added,
it turns the `Players` into a series of text labels using `ForValues`, which
will automatically create and remove them as the `Players` list changes.

```lua
scope:ForValues(props.Players, function(use, scope, player)
	return scope:New "TextLabel" {
		Name = "PlayerListRow: " .. player.DisplayName,

		Size = UDim2.new(1, 0, 0, 25),
		BackgroundTransparency = 1,

		Text = player.DisplayName,
		TextColor3 = Color3.new(1, 1, 1),
		Font = Enum.Font.GothamMedium,
		TextSize = 16,
		TextXAlignment = "Right",
		TextTruncate = "AtEnd",

		[Children] = scope:New "UIPadding" {
			PaddingLeft = UDim.new(0, 10),
			PaddingRight = UDim.new(0, 10)
		}
	}
end)
```

That's all that the `PlayerList` component has to do.

Later on, the code creates a `Value` object to store a list of players, and
update it every time a player joins or leaves the game.

```lua
local players = scope:Value(Players:GetPlayers())
local function updatePlayers()
	players:set(Players:GetPlayers())
end
table.insert(scope, {
	Players.PlayerAdded:Connect(updatePlayers),
	Players.PlayerRemoving:Connect(updatePlayers)
})
```

That object can then be passed in as `Players` when creating the `PlayerList`.

```lua
local gui = scope:New "ScreenGui" {
	Name = "PlayerListGui",
	Parent = Players.LocalPlayer:FindFirstChildOfClass("PlayerGui"),

	[Children] = scope:PlayerList {
		Players = players
	}
}
```
