---
name: "Roblox UI: Menu de Quadradinhos Estilo 'Roube um Ovo' (Tile Grid Arcade)"
description: "Sistema completo de interface em quadradinhos estilo 'Roube um Ovo' / Steal-a-Brainrot / Simulator: cards 1:1 com UIStroke grosso, sombra 3D arcade, gradientes de raridade, ViewportFrame 3D e animações bounce."
category: "UI & Menus"
locked: true
---

# Menu de Quadradinhos Estilo "Roube um Ovo" (Tile Grid Arcade UI)

## Identidade Visual Obrigatória desse Estilo
Quando o usuário pedir um **menu de quadradinhos estilo "Roube um Ovo" / arcade / simulador vibrante**:
1. **Cards Quadrados Perfeitos (`1:1`)**:
   - Container com `UIGridLayout` (`CellSize = UDim2.fromOffset(118, 118)` ou proporcional com `UIAspectRatioConstraint = 1.0`, `CellPadding = UDim2.fromOffset(12, 12)`).
2. **Efeito Botão 3D Arcade (Sombra Inferior Sólida + Borda Grossa)**:
   - Cada quadradinho tem:
     - `BackShadow` (`Frame` mais escuro deslocado `Y + 6px`, `UICorner(0, 18)`) para dar volume 3D clicável!
     - `Face` (`TextButton`/`ImageButton` acima com `UICorner(0, 18)`, `UIStroke` grosso `3.5px` branco ou cor da raridade, e `UIGradient` vertical 2 tons vibrantes!).
3. **Raridades Claras por Cor & Gradiente**:
   - **Comum**: Cinza/Azul suave (`#E2E8F0` → `#94A3B8`)
   - **Raro**: Azul elétrico (`#38BDF8` → `#0284C7`)
   - **Épico**: Roxo vibrante (`#C084FC` → `#7E22CE`)
   - **Lendário**: Dourado quente (`#FDE047` → `#EA580C`)
   - **Mítico / Secreto**: Rosa/Arco-íris neon (`#FF4D8D` → `#7C3AED`, com `UIStroke` brilhante!)
4. **Conteúdo dentro de Cada Quadradinho**:
   - Centro: `ViewportFrame` com o modelo 3D do ovo/item/pet girando suavemente (ou `ImageLabel` nítido).
   - Canto superior esquerdo: Badge de raridade ou multiplicador (`x2`, `RARO`).
   - Canto superior direito: Quantidade (`x3`) ou status (`EQUIPADO`).
   - Faixa inferior: Nome em `FredokaOne` / `GothamBlack` + preço/ganho (`$1.5K/s`) com `UIStroke` preto de `2px` para legibilidade instantânea!
5. **Animação Bounce Juice (`TweenService` + `UIScale`)**:
   - `MouseEnter` -> escala para `1.06` (`Back.Out`, `0.14s`).
   - `MouseButton1Down` -> afunda para `0.94` e `Face` desce `4px` (efeito botão físico!).
   - `MouseLeave` / `MouseButton1Up` -> volta para `1.0` (`Back.Out`, `0.16s`).

## Template Luau `--!strict` Pronto para `execute_luau`
```lua
--!strict
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")

export type TileItem = {
    Id: string,
    Name: string,
    PriceText: string,
    BadgeText: string?,
    Rarity: "Comum" | "Raro" | "Epico" | "Lendario" | "Mitico",
    PreviewModel: Instance?,
}

local RARITY_STYLE = {
    Comum    = { Top = Color3.fromRGB(226, 232, 240), Bot = Color3.fromRGB(148, 163, 184), Stroke = Color3.fromRGB(100, 116, 139) },
    Raro     = { Top = Color3.fromRGB(96, 205, 255),  Bot = Color3.fromRGB(14, 116, 224),  Stroke = Color3.fromRGB(186, 230, 253) },
    Epico    = { Top = Color3.fromRGB(205, 132, 255), Bot = Color3.fromRGB(126, 34, 206),  Stroke = Color3.fromRGB(233, 213, 255) },
    Lendario = { Top = Color3.fromRGB(255, 224, 71),  Bot = Color3.fromRGB(234, 88, 12),   Stroke = Color3.fromRGB(254, 249, 195) },
    Mitico   = { Top = Color3.fromRGB(255, 92, 168),  Bot = Color3.fromRGB(124, 58, 237),  Stroke = Color3.fromRGB(255, 214, 240) },
}

local function createArcadeTile(parent: Instance, item: TileItem, onClick: (TileItem) -> ()): Frame
    local st = RARITY_STYLE[item.Rarity] or RARITY_STYLE.Comum
    local wrapper = Instance.new("Frame")
    wrapper.Name = "Tile_" .. item.Id
    wrapper.BackgroundTransparency = 1
    wrapper.Parent = parent

    local scale = Instance.new("UIScale")
    scale.Parent = wrapper

    -- 3D extruded arcade shadow layer
    local shadow = Instance.new("Frame")
    shadow.Name = "Shadow"
    shadow.Size = UDim2.new(1, 0, 1, -6)
    shadow.Position = UDim2.fromOffset(0, 6)
    shadow.BackgroundColor3 = st.Bot:Lerp(Color3.new(0, 0, 0), 0.45)
    shadow.BorderSizePixel = 0
    shadow.Parent = wrapper
    local sc = Instance.new("UICorner"); sc.CornerRadius = UDim.new(0, 18); sc.Parent = shadow

    -- Clickable tile face
    local face = Instance.new("TextButton")
    face.Name = "Face"
    face.Text = ""
    face.AutoButtonColor = false
    face.Size = UDim2.new(1, 0, 1, -6)
    face.Position = UDim2.fromOffset(0, 0)
    face.BackgroundColor3 = Color3.new(1, 1, 1)
    face.BorderSizePixel = 0
    face.Parent = wrapper

    local corner = Instance.new("UICorner"); corner.CornerRadius = UDim.new(0, 18); corner.Parent = face
    local stroke = Instance.new("UIStroke"); stroke.Thickness = 3.5; stroke.Color = st.Stroke; stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border; stroke.Parent = face
    local grad = Instance.new("UIGradient")
    grad.Rotation = 90
    grad.Color = ColorSequence.new(st.Top, st.Bot)
    grad.Parent = face

    -- Optional 3D ViewportFrame inside tile
    local vp = Instance.new("ViewportFrame")
    vp.Name = "Preview3D"
    vp.BackgroundTransparency = 1
    vp.Size = UDim2.new(0.76, 0, 0.56, 0)
    vp.Position = UDim2.fromScale(0.12, 0.14)
    vp.Parent = face

    -- Title & price pill
    local title = Instance.new("TextLabel")
    title.BackgroundTransparency = 1
    title.Size = UDim2.new(1, -12, 0, 20)
    title.Position = UDim2.new(0, 6, 1, -38)
    title.Font = Enum.Font.FredokaOne
    title.TextScaled = true
    title.TextColor3 = Color3.new(1, 1, 1)
    title.Text = item.Name
    title.Parent = face
    local ts = Instance.new("UIStroke"); ts.Thickness = 2; ts.Color = Color3.fromRGB(15, 23, 42); ts.Parent = title

    local price = Instance.new("TextLabel")
    price.BackgroundTransparency = 1
    price.Size = UDim2.new(1, -12, 0, 16)
    price.Position = UDim2.new(0, 6, 1, -20)
    price.Font = Enum.Font.GothamBlack
    price.TextScaled = true
    price.TextColor3 = Color3.fromRGB(134, 239, 172)
    price.Text = item.PriceText
    price.Parent = face
    local ps = Instance.new("UIStroke"); ps.Thickness = 1.8; ps.Color = Color3.fromRGB(15, 23, 42); ps.Parent = price

    if item.BadgeText then
        local badge = Instance.new("TextLabel")
        badge.Size = UDim2.fromOffset(48, 20)
        badge.Position = UDim2.fromOffset(6, 6)
        badge.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
        badge.BackgroundTransparency = 0.25
        badge.Font = Enum.Font.GothamBlack
        badge.TextSize = 11
        badge.TextColor3 = Color3.new(1, 1, 1)
        badge.Text = item.BadgeText
        badge.Parent = face
        local bc = Instance.new("UICorner"); bc.CornerRadius = UDim.new(1, 0); bc.Parent = badge
    end

    -- Arcade hover & press bounce
    local bounce = TweenInfo.new(0.14, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
    face.MouseEnter:Connect(function()
        TweenService:Create(scale, bounce, { Scale = 1.06 }):Play()
    end)
    face.MouseLeave:Connect(function()
        TweenService:Create(scale, bounce, { Scale = 1.0 }):Play()
        TweenService:Create(face, bounce, { Position = UDim2.fromOffset(0, 0) }):Play()
    end)
    face.MouseButton1Down:Connect(function()
        TweenService:Create(scale, bounce, { Scale = 0.94 }):Play()
        TweenService:Create(face, bounce, { Position = UDim2.fromOffset(0, 4) }):Play()
    end)
    face.MouseButton1Up:Connect(function()
        TweenService:Create(scale, bounce, { Scale = 1.04 }):Play()
        TweenService:Create(face, bounce, { Position = UDim2.fromOffset(0, 0) }):Play()
    end)
    face.MouseButton1Click:Connect(function()
        onClick(item)
    end)
    return wrapper
end
```
- Sempre use `ScreenGui.ResetOnSpawn = false`, `ZIndexBehavior = Enum.ZIndexBehavior.Sibling` e `IgnoreGuiInset = false` + `UIScale` responsivo baseado no `ViewportSize` para funcionar perfeito em Mobile, Tablet e PC!
