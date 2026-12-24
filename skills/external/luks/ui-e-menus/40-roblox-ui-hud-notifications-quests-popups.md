---
name: "Roblox UI: HUD de Moedas, Toasts Animados & Missões"
description: "Contadores animados com abreviação (1.2K/4.8M/2.1B), sistema de toasts empilháveis sem poluir a tela, barra de nível/XP e rastreador minimalista de missões."
category: "UI & Menus"
locked: true
---

# HUD de Moedas, Toasts Animados & Rastreador de Missões

## 1. Formatação Profissional de Números Grandes (Simulators & Tycoons)
```lua
--!strict
local SUFFIXES = { "", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc" }

local function formatNumber(value: number): string
    if value < 1000 then
        return tostring(math.floor(value))
    end
    local tier = math.floor(math.log10(math.abs(value)) / 3)
    tier = math.clamp(tier, 1, #SUFFIXES - 1)
    local scaled = value / (10 ^ (tier * 3))
    return string.format("%.2f%s", scaled, SUFFIXES[tier + 1]):gsub("%.00", "")
end
```
- **Animação de Contagem (Rolling Counter)**: quando o dinheiro sobe, interpole o valor exibido em `0.25s` e dê um pequeno pulse de `UIScale` (`1.0 -> 1.12 -> 1.0`) na pílula de moeda + texto flutuante `+$250` subindo e sumindo (`TweenService`)!

## 2. Sistema de Toasts Clean Empilháveis (Topo-Centro)
- Use um container invisível no topo-centro (`UIListLayout` vertical, `HorizontalAlignment = Center`, `Padding = 6px`) com limite máximo de **3 toasts simultâneos**.
- Cada toast entra deslizando com `UIScale (0.85 -> 1.0)` em `0.18s`, permanece `2.8s` e sai suavemente (`Transparency -> 1`) antes de `Destroy()`.
- Cores semânticas limpas: Sucesso (`#22C55E`), Raro/Recompensa (`#A855F7`), Alerta (`#F59E0B`), Erro (`#EF4444`).

## 3. Card Minimalista de Missão / Quest (Lateral Direita)
- Card translúcido compacto (`240px` de largura) com título da missão, barra de progresso arredondada animada (`0% -> 100%`) e botão **"Resgatar!"** pulsante em verde quando completa.
