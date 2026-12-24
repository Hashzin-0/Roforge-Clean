---
name: "Roblox Sistema de Ovos, Chocar (Hatching 3D) & Pets Seguidores"
description: "Sistema completo de ovos 3D modelados no Blender, sorteio ponderado server-side, animação de chocar na frente da câmera e pets seguindo suavemente em formação."
category: "Roblox Studio"
locked: true
---

# Ovos, Chocar (Egg Hatching 3D) & Pets Seguidores

## 1. Sorteio Ponderado 100% Server-Side (Anti-Exploit)
```lua
--!strict
export type EggEntry = { PetId: string, Rarity: string, Weight: number, Multiplier: number }

local function rollWeightedPet(pool: { EggEntry }, luckMultiplier: number): EggEntry
    local total = 0
    local adjusted: { { entry: EggEntry, w: number } } = {}
    for _, item in pool do
        -- Luck melhora discretamente itens mais raros (menor peso)
        local w = item.Weight < 10 and (item.Weight * math.max(1, luckMultiplier)) or item.Weight
        total += w
        table.insert(adjusted, { entry = item, w = w })
    end
    local roll = math.random() * total
    local acc = 0
    for _, row in adjusted do
        acc += row.w
        if roll <= acc then return row.entry end
    end
    return pool[1]
end
```

## 2. Animação de Chocar Ovo 3D na Frente da Câmera (Cliente)
1. Clone o modelo 3D do ovo (criado no Blender!) em `workspace.CurrentCamera` ou em um `Model` posicionado a `camera.CFrame * CFrame.new(0, -0.3, -5.5)` atualizado no `RenderStepped`.
2. Faça o ovo tremer aumentando a frequência e amplitude (`math.sin(t * freq) * amp`) com 3–4 balanços progressivos + som de rachadura crescente.
3. No clímax: estoure partículas de brilho (`ParticleEmitter:Emit(30)`), troque pelo modelo 3D do Pet ganho com rotação suave + banner colorido da raridade (`ÉPICO!`, `LENDÁRIO!`, `MÍTICO!`).

## 3. Pets Seguidores em Formação Suave (Sem Lag de Física)
- Mova os pets equipados em `RunService.Heartbeat` / `RenderStepped` (no cliente para visual 60 FPS ultra-liso!) usando formação em arco atrás do `HumanoidRootPart`:
  - Ângulo distribuído igualmente por pet (`offset = CFrame.new(x, bobY, z)` com `bobY = math.sin(t * 4 + idx) * 0.35`).
  - Interpole suavemente com `currentCF:Lerp(targetCF, math.clamp(dt * 8, 0, 1))` usando `petModel:PivotTo(...)` — zero travamentos de colisão (`CanCollide = false`, `Anchored = true`).
