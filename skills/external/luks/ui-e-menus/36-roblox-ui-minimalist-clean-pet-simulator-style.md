---
name: "Roblox UI: Menu Minimalista & Clean Estilo 'Pet Simulator'"
description: "Interface minimalista, super limpa e moderna estilo Pet Simulator 99: barra lateral de ícones arredondados com badges, janela central clean, busca, botão Equipar Melhores, grid respirável e transições Back/Spring."
category: "UI & Menus"
locked: true
---

# Menu Minimalista & Clean Estilo "Pet Simulator"

## Pilares Visuais do Estilo Pet Simulator Clean
Quando o usuário pedir um **menu minimalista e clean igual Pet Simulator**:
1. **Hierarquia Ultra-Limpa & Muito Respiro (`UIPadding`)**:
   - Fundo claro elegante (`#FFFFFF` / `#F8FAFC`) ou Dark Clean (`#131522` / `#1B1E30`) com borda sutil (`UIStroke` `2.5px` `#E2E8F0` ou `#2E334E`) e cantos generosos (`UICorner(0, 22)`).
   - **Zero poluição visual**: apenas os dados essenciais em cada card (ícone/Viewport 3D + número de poder/força limpo no rodapé + check azul/verde quando equipado).
2. **Dock Lateral Esquerdo Flutuante (Botões Quadrados Arredondados)**:
   - Coluna vertical compacta na esquerda (`Pets`, `Loja`, `Inventário`, `Trocas`, `Configurações`), cada botão quadrado `58×58` com `UICorner(0, 16)`, fundo branco/vidro clean, borda grossinha limpa, ícone nítido e bolinha vermelha de notificação (`Badge`) no canto superior direito.
3. **Janela Central Modal Clean com Cabeçalho Flutuante**:
   - Título arredondado flutuando levemente no topo esquerdo + botão **`X`** circular vermelho (`#EF4444`) no canto superior direito.
   - Barra de ação limpa logo abaixo do cabeçalho: **Input de Pesquisa** (`Pesquisar...`) + contador (`4 / 15 Equipados`) + botão verde pill **"Equipar Melhores"** (`#22C55E`)!
4. **Grid de Itens Clean & Responsivo**:
   - `ScrollingFrame` com `ScrollBarThickness = 5`, `AutomaticCanvasSize = Enum.AutomaticSize.Y`, `UIGridLayout` (`CellPadding = 10px`, `UIAspectRatioConstraint = 1:1`), itens equipados destacados com `UIStroke` verde/ciano suave + ícone `✓` minimalista.
5. **Abertura/Fechamento Suave (`Back.Out` / `Quad.Out`)**:
   - Ao abrir qualquer janela, feche as outras automaticamente (nunca sobrepor 2 modais!), faça `UIScale` ir de `0.86 -> 1.0` em `0.22s` (`Enum.EasingStyle.Back, Enum.EasingDirection.Out`) com escurecimento sutil de fundo (`Backdrop` `BackgroundTransparency = 0.55`).

## Template Luau `--!strict` Clean & Funcional
```lua
--!strict
local TweenService = game:GetService("TweenService")

local THEME = {
    PanelBg     = Color3.fromRGB(248, 250, 252), -- Clean light (ou 20,22,34 para Dark Clean)
    CardBg      = Color3.fromRGB(255, 255, 255),
    Stroke      = Color3.fromRGB(226, 232, 240),
    TextPrimary = Color3.fromRGB(15, 23, 42),
    TextMuted   = Color3.fromRGB(100, 116, 139),
    AccentGreen = Color3.fromRGB(34, 197, 94),
    AccentBlue  = Color3.fromRGB(59, 130, 246),
    DangerRed   = Color3.fromRGB(239, 68, 68),
}

local function buildCleanPetSimModal(screenGui: ScreenGui, titleText: string): (Frame, ScrollingFrame, TextBox, TextButton)
    local backdrop = Instance.new("Frame")
    backdrop.Name = "CleanModalBackdrop"
    backdrop.Size = UDim2.fromScale(1, 1)
    backdrop.BackgroundColor3 = Color3.fromRGB(9, 11, 20)
    backdrop.BackgroundTransparency = 0.52
    backdrop.Visible = false
    backdrop.Parent = screenGui

    local panel = Instance.new("Frame")
    panel.Name = "CleanPanel"
    panel.AnchorPoint = Vector2.new(0.5, 0.5)
    panel.Position = UDim2.fromScale(0.5, 0.5)
    panel.Size = UDim2.fromScale(0.64, 0.68)
    panel.BackgroundColor3 = THEME.PanelBg
    panel.BorderSizePixel = 0
    panel.Parent = backdrop

    local sizeLimit = Instance.new("UISizeConstraint")
    sizeLimit.MinSize = Vector2.new(440, 320)
    sizeLimit.MaxSize = Vector2.new(860, 560)
    sizeLimit.Parent = panel

    local pc = Instance.new("UICorner"); pc.CornerRadius = UDim.new(0, 24); pc.Parent = panel
    local ps = Instance.new("UIStroke"); ps.Thickness = 3; ps.Color = THEME.Stroke; ps.Parent = panel
    local pScale = Instance.new("UIScale"); pScale.Scale = 0.88; pScale.Parent = panel
    local pad = Instance.new("UIPadding")
    pad.PaddingTop = UDim.new(0, 18); pad.PaddingBottom = UDim.new(0, 18)
    pad.PaddingLeft = UDim.new(0, 20); pad.PaddingRight = UDim.new(0, 20)
    pad.Parent = panel

    -- Clean Header
    local header = Instance.new("Frame")
    header.Name = "Header"
    header.Size = UDim2.new(1, 0, 0, 42)
    header.BackgroundTransparency = 1
    header.Parent = panel

    local title = Instance.new("TextLabel")
    title.BackgroundTransparency = 1
    title.Size = UDim2.new(0.7, 0, 1, 0)
    title.Font = Enum.Font.FredokaOne
    title.TextSize = 26
    title.TextXAlignment = Enum.TextXAlignment.Left
    title.TextColor3 = THEME.TextPrimary
    title.Text = titleText
    title.Parent = header

    local closeBtn = Instance.new("TextButton")
    closeBtn.Name = "CloseButton"
    closeBtn.Size = UDim2.fromOffset(38, 38)
    closeBtn.AnchorPoint = Vector2.new(1, 0.5)
    closeBtn.Position = UDim2.fromScale(1, 0.5)
    closeBtn.BackgroundColor3 = THEME.DangerRed
    closeBtn.Font = Enum.Font.FredokaOne
    closeBtn.TextSize = 20
    closeBtn.TextColor3 = Color3.new(1, 1, 1)
    closeBtn.Text = "X"
    closeBtn.Parent = header
    local cc = Instance.new("UICorner"); cc.CornerRadius = UDim.new(1, 0); cc.Parent = closeBtn

    -- Clean Toolbar (Search + Equip Best)
    local bar = Instance.new("Frame")
    bar.Size = UDim2.new(1, 0, 0, 38)
    bar.Position = UDim2.fromOffset(0, 50)
    bar.BackgroundTransparency = 1
    bar.Parent = panel

    local search = Instance.new("TextBox")
    search.Name = "SearchInput"
    search.Size = UDim2.new(1, -172, 1, 0)
    search.BackgroundColor3 = THEME.CardBg
    search.Font = Enum.Font.GothamMedium
    search.TextSize = 14
    search.PlaceholderText = "Pesquisar itens ou pets..."
    search.PlaceholderColor3 = THEME.TextMuted
    search.TextColor3 = THEME.TextPrimary
    search.Text = ""
    search.TextXAlignment = Enum.TextXAlignment.Left
    search.ClearTextOnFocus = false
    search.Parent = bar
    local sCorner = Instance.new("UICorner"); sCorner.CornerRadius = UDim.new(0, 12); sCorner.Parent = search
    local sStroke = Instance.new("UIStroke"); sStroke.Thickness = 1.8; sStroke.Color = THEME.Stroke; sStroke.Parent = search
    local sPad = Instance.new("UIPadding"); sPad.PaddingLeft = UDim.new(0, 12); sPad.Parent = search

    local equipBest = Instance.new("TextButton")
    equipBest.Name = "EquipBestButton"
    equipBest.Size = UDim2.fromOffset(160, 38)
    equipBest.AnchorPoint = Vector2.new(1, 0)
    equipBest.Position = UDim2.fromScale(1, 0)
    equipBest.BackgroundColor3 = THEME.AccentGreen
    equipBest.Font = Enum.Font.FredokaOne
    equipBest.TextSize = 15
    equipBest.TextColor3 = Color3.new(1, 1, 1)
    equipBest.Text = "Equipar Melhores"
    equipBest.Parent = bar
    local eCorner = Instance.new("UICorner"); eCorner.CornerRadius = UDim.new(0, 12); eCorner.Parent = equipBest

    -- Clean Responsive Scrolling Grid
    local grid = Instance.new("ScrollingFrame")
    grid.Name = "ItemsGrid"
    grid.Position = UDim2.fromOffset(0, 100)
    grid.Size = UDim2.new(1, 0, 1, -100)
    grid.BackgroundTransparency = 1
    grid.BorderSizePixel = 0
    grid.ScrollBarThickness = 5
    grid.ScrollBarImageColor3 = THEME.TextMuted
    grid.AutomaticCanvasSize = Enum.AutomaticSize.Y
    grid.CanvasSize = UDim2.new()
    grid.Parent = panel

    local layout = Instance.new("UIGridLayout")
    layout.CellSize = UDim2.fromOffset(104, 104)
    layout.CellPadding = UDim2.fromOffset(10, 10)
    layout.SortOrder = Enum.SortOrder.LayoutOrder
    layout.Parent = grid

    closeBtn.MouseButton1Click:Connect(function()
        TweenService:Create(pScale, TweenInfo.new(0.14, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Scale = 0.88 }):Play()
        task.delay(0.14, function() backdrop.Visible = false end)
    end)

    return backdrop, grid, search, equipBest
end
```
- **Regra de Responsividade**: Sempre teste em telas 16:9 e Mobile (`1280×720` e `844×390`) usando `UISizeConstraint` e `UIPadding` para garantir que nenhum texto fique cortado.
