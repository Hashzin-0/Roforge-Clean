# Services

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Stephen Leitnick e colaboradores de Knit. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/Sleitnick/Knit/blob/bb1ecf3dea69ca89147b9abe802a8c14399cb5e5/LICENSE.md).
- **Versão original e nota:** [fonte fixada](https://github.com/Sleitnick/Knit/blob/bb1ecf3dea69ca89147b9abe802a8c14399cb5e5/docs/services.md).
- **Manutenção:** o autor arquivou Knit; este cofre serve à leitura de projetos existentes. [Aviso de arquivamento](https://github.com/Sleitnick/Knit/blob/bb1ecf3dea69ca89147b9abe802a8c14399cb5e5/ARCHIVAL.md).
- **Escopo:** documentação da biblioteca na revisão fixada; trechos de instalação e componentes dinâmicos do site não acompanham a nota. Não é garantia universal de desempenho ou disponibilidade de versões posteriores.

[[00 Start Here/Home|Voltar ao índice]]

## Services Defined

Services are singleton provider objects that serve a specific purpose on the server. For instance, a game might have a PointsService, which manages in-game points for the players.

A game might have many services. They will serve as the backbone of a game.

For the sake of example, we will slowly develop PointsService to show how a service is constructed.

## Creating Services

In its simplest form, a service can be created like so:

```lua
local PointsService = Knit.CreateService { Name = "PointsService", Client = {} }

return PointsService
```

**Client table optional**
The `Client` table is optional for the constructor. However, it will be added by Knit if left out. For the sake of code clarity, it is recommended to keep it in the constructor as shown above.


**No client table forces server-only mode**
If the `Client` table is omitted, the service will be interpreted as server-side only. This means that the client will _not_ be able to access this service using `Knit.GetService` on the client.
**Caution**

The `Name` field is required. This name is how code outside of your service will find it. This name must be unique from all other services. It is best practice to name your variable the same as the service name (e.g. `local PointsService` matches `Name = "PointsService"`).

The last line (`return PointsService`) assumes this code is written in a ModuleScript, which is best practice for containing services.

## Adding methods

Services are just simple tables at the end of the day. As such, it is very easy to add methods to services.

```lua
function PointsService:AddPoints(player, amount)
	-- TODO: add points
end

function PointsService:GetPoints(player)
	return 0
end
```

## Adding properties

Again, services are just tables. So we can simply add in properties as we want. In our above method, we are returning `0` for `GetPoints()` because we have nowhere to store/retrieve points. Likewise, our `AddPoints()` method can't do anything. Let's change that. Let's create a property that holds a table of points per player:

```lua
PointsService.PointsPerPlayer = {}
```

## Using methods and properties

Now we can change our `AddPoints()` and `GetPoints()` methods to use this field.

```lua
PointsService.PointsPerPlayer = {}

function PointsService:AddPoints(player, amount)
	local points = self:GetPoints(player) -- Current amount of points
	points += amount                      -- Add points
	self.PointsPerPlayer[player] = points -- Store points
end

function PointsService:GetPoints(player)
	local points = self.PointsPerPlayer[player]
	return if points ~= nil then points else 0 -- Return 0 if no points found for player
end
```

## Using events

What if we want to fire an event when the amount of points changes? This is easy. We can assign an event named `PointsChanged` as a property of our service, and have our `AddPoints()` method fire the event:

```lua
-- Load the Signal module and create PointsChanged signal:
local Signal = require(Knit.Util.Signal)
PointsService.PointsChanged = Signal.new()

-- Modify AddPoints:
function PointsService:AddPoints(player, amount)
	local points = self:GetPoints(player)
	points += amount
	self.PointsPerPlayer[player] = points
	-- Fire event signal, as long as we actually changed the points:
	if amount ~= 0 then
		self.PointsChanged:Fire(player, points)
	end
end
```

Another service could then listen for the changes on that event:

```lua
function SomeOtherService:KnitStart()
	local PointsService = Knit.GetService("PointsService")
	PointsService.PointsChanged:Connect(function(player, points)
		print("Points changed for " .. player.Name .. ":", points)
	end)
end
```

## KnitInit and KnitStart

In that last code snippet, there's an odd `KnitStart()` method. This is part of the Knit lifecycle (read more under [[02 Ordem de inicialização/executionmodel|execution model]]). These methods are optional, but very useful for orchestrating communication between other services.

When a service is first created, it is not guaranteed that other services are also created and ready to be used. The `KnitInit` and `KnitStart` methods come to save the day! After all services are created and the `Knit.Start()` method is fired, the `KnitInit` methods of all services will be fired.

From the `KnitInit` method, we can guarantee that all other services have been created. However, we still cannot guarantee that those services are ready to be consumed. Therefore, we can _reference_ them within the `Init` step, but we should never _use_ them (e.g. use the methods or events attached to those other services).

After all `KnitInit` methods have finished, all `KnitStart` methods are then fired. At this point, we can guarantee that all `KnitInits` are done, and thus can freely access other services.

In order to maintain this pattern, be sure to set up your service in the `Init` method (or earlier; just in the ModuleScript itself). By the time `KnitStart` methods are being fired, your services should be available for use.

## Cleaning Up Unused Memory

Alright, back to our PointsService! We have a problem... We have created a [memory leak](https://en.wikipedia.org/wiki/Memory_leak)! When we add points for a player, we add the player to the table. What happens when the player leaves? Nothing! And that's a problem. That player's data is forever held onto within that `PointsPerPlayer` table. To fix this, we need to clear out that data when the player leaves. We can use the `KnitInit` method to hook up to the `Players.PlayerRemoving` event and remove the data:

```lua
function PointsService:KnitInit()
	game:GetService("Players").PlayerRemoving:Connect(function(player)
		-- Clear out the data for the player when the player leaves:
		self.PointsPerPlayer[player] = nil
	end)
end
```

While memory management is not unique to Knit, it is still an important aspect to consider when making your game. Even a garbage-collected language like Lua can have memory leaks introduced by the developer.
