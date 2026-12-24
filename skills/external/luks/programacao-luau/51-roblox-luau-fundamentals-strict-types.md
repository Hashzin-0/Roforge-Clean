---
name: "Programação em Luau: Fundamentos, --!strict & Sintaxe Moderna"
description: "Guia definitivo de programação em Luau moderno para Roblox: --!strict, tipos estáticos, generics, biblioteca task, string interpolation, table.freeze e padrões zero-bug."
category: "Programação Luau"
locked: true
---

# Programação Profissional em Luau (`--!strict` & Recursos Modernos)

## 1. Cabeçalho & Tipagem Estrita Obrigatória
Sempre comece scripts e módulos com `--!strict` (e `--!native` em módulos matemáticos/loops pesados no servidor quando benéfico):
```lua
--!strict
export type PlayerProfile = {
    Coins: number,
    Gems: number,
    Rank: "Bronze" | "Prata" | "Ouro" | "Mitico",
    Inventory: { [string]: number },
    EquippedPetId: string?,
}

local function addCoins(profile: PlayerProfile, amount: number): number
    assert(amount >= 0 and amount == amount, "amount deve ser número finito positivo")
    profile.Coins += amount
    return profile.Coins
end
```

## 2. Substituições Obrigatórias (Moderno vs Depreciado)
| ❌ NUNCA usar (Legado/Lento) | ✅ SEMPRE usar (Luau Moderno) |
| :--- | :--- |
| `wait(n)` / `spawn(fn)` / `delay(t, fn)` | `task.wait(n)` / `task.spawn(fn)` / `task.delay(t, fn)` / `task.defer(fn)` |
| `pairs(t)` / `ipairs(t)` | Iteração generalizada: `for k, v in t do` |
| `a and b or c` (buga se `b == false`!) | `if a then b else c` (expressão nativa Luau!) |
| `"Olá " .. nome .. " (" .. tostring(lvl) .. ")"` | Interpolação: `` `Olá {nome} ({lvl})` `` |
| `model:SetPrimaryPartCFrame(cf)` | `model:PivotTo(cf)` e `model:GetPivot()` |
| `Humanoid:LoadAnimation(anim)` | `Animator:LoadAnimation(anim)` |
| `BodyVelocity` / `BodyGyro` / `BodyPosition` | `LinearVelocity` / `AlignOrientation` / `AlignPosition` |
| `table.getn(t)` / `x = x + 1` | `#t` / `x += 1` / `str ..= "!"` |

## 3. Segurança de Tipos & Tabelas Imutáveis
- Use `table.freeze({ ... })` em tabelas de configuração (preços, raridades, stats de armas) para impedir mutação acidental em runtime.
- Use `table.create(size, defaultVal)` quando souber o tamanho de arrays grandes (evita realocações!).
- Sempre cheque `local inst = parent:FindFirstChild("X"); if inst and inst:IsA("BasePart") then ... end` para refinamento de tipo limpo em `--!strict` sem casts inseguros.
