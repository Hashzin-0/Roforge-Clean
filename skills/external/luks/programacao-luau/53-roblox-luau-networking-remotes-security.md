---
name: "Networking em Luau: RemoteEvent, UnreliableRemoteEvent & Anti-Exploit"
description: "Comunicação Client-Server segura no Roblox: validação estrita contra exploits/NaN, rate-limiting por jogador, UnreliableRemoteEvent para VFX/movimento e otimização de banda."
category: "Programação Luau"
locked: true
---

# Networking em Luau & Segurança Anti-Exploit

## Regra #1 do Roblox Multiplayer: NUNCA Confie no Cliente!
Exploiters conseguem disparar qualquer `RemoteEvent` com argumentos falsos (`nil`, `math.huge`, `0/0` (`NaN`), tabelas gigantes, strings de 1 MB ou 1000 chamadas por segundo).

## Padrão Obrigatório de Validação Server-Side
```lua
--!strict
local Players = game:GetService("Players")

local rateLimits: { [Player]: number } = {}
Players.PlayerRemoving:Connect(function(p) rateLimits[p] = nil end)

local function allowRequest(player: Player, minIntervalSec: number): boolean
    local now = os.clock()
    local prev = rateLimits[player] or 0
    if now - prev < minIntervalSec then
        return false
    end
    rateLimits[player] = now
    return true
end

local function isFinitePositiveInt(v: unknown, maxVal: number): boolean
    return typeof(v) == "number"
        and v == v -- bloqueia NaN!
        and v ~= math.huge
        and v >= 1
        and v <= maxVal
        and math.floor(v) == v
end

BuyItemRemote.OnServerEvent:Connect(function(player: Player, itemId: unknown, qty: unknown)
    if not allowRequest(player, 0.25) then return end
    if typeof(itemId) ~= "string" or #itemId > 64 then return end
    if not isFinitePositiveInt(qty, 99) then return end
    -- Busque preço SEMPRE na tabela do servidor (nunca aceite preço vindo do cliente!)
end)
```

## Regras de Ouro de Rede & Latência
1. **NUNCA use `RemoteFunction:InvokeClient()`**: se um cliente desconectar ou travar intencionalmente o callback, o servidor trava para sempre naquela thread! Use `RemoteEvent` assíncrono com timeout.
2. **Use `UnreliableRemoteEvent`** para VFX frequentes, passos, posição de olhar da cabeça ou efeitos cosméticos onde perder 1 pacote não importa — economiza muita banda e evita engasgos na fila confiável!
3. **Valide Distância no Servidor**: ao coletar ovo, abrir loja física ou atacar inimigo, cheque `(playerHRP.Position - targetPos).Magnitude <= MAX_RANGE + 4` (margem pequena para latência).
