---
name: "Arquitetura Luau: ModuleScripts, OOP Tipado, Cleanup & CollectionService"
description: "Organização escalável de projetos Roblox em Luau: OOP tipado com metatables, padrão Service/Controller limpo, limpeza automática de conexões (Maid/Trove) e CollectionService."
category: "Programação Luau"
locked: true
---

# Arquitetura Limpa em Luau (ModuleScripts, OOP & Zero Memory Leak)

## 1. Estrutura Padrão Profissional no Explorer
- **`ReplicatedStorage/Shared/`**: `Config/` (tabelas congeladas de itens/pets/ovos), `Types.luau`, `Utils/` (`FormatNumber`, `Signal`, `Cleaner`), `Remotes/` (`Folder` central de `RemoteEvent`s).
- **`ServerScriptService/Services/`**: `DataService`, `EconomyService`, `CombatService`, `EggService`, inicializados por 1 único `ServerBootstrap.server.luau` em ordem determinística (`Init()` → `Start()`).
- **`StarterPlayer/StarterPlayerScripts/Controllers/`**: `UIController`, `CameraController`, `InputController`, `PetVisualController`, inicializados por 1 único `ClientBootstrap.client.luau`.

## 2. Classe OOP Tipada em Luau `--!strict` com Cleanup Garantido
```lua
--!strict
local WeaponInstance = {}
WeaponInstance.__index = WeaponInstance

export type WeaponInstance = typeof(setmetatable({} :: {
    Owner: Player,
    Tool: Tool,
    Cooldown: number,
    _lastSwing: number,
    _connections: { RBXScriptConnection },
}, WeaponInstance))

function WeaponInstance.new(owner: Player, tool: Tool, cooldown: number): WeaponInstance
    local self = setmetatable({
        Owner = owner,
        Tool = tool,
        Cooldown = cooldown,
        _lastSwing = 0,
        _connections = {},
    }, WeaponInstance)

    table.insert(self._connections, tool.Activated:Connect(function()
        self:TrySwing()
    end))
    table.insert(self._connections, tool.Destroying:Connect(function()
        self:Destroy()
    end))
    return self
end

function WeaponInstance.TrySwing(self: WeaponInstance)
    local now = os.clock()
    if now - self._lastSwing < self.Cooldown then return end
    self._lastSwing = now
    -- Executar lógica do golpe aqui
end

function WeaponInstance.Destroy(self: WeaponInstance)
    for _, conn in self._connections do
        if conn.Connected then conn:Disconnect() end
    end
    table.clear(self._connections)
end

return WeaponInstance
```

## 3. Componentes Orientados a Tags (`CollectionService`)
- Em vez de duplicar scripts dentro de 50 moedas, portas ou ovos no mapa, adicione **1 Tag** (`CollectionService:AddTag(obj, "CollectibleEgg")`) e gerencie todas em **1 único ModuleScript** ouvindo `GetInstanceAddedSignal` + `GetInstanceRemovedSignal`!
