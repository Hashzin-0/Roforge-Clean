---
name: "Roblox UI: Inventário, Hotbar Customizada & Equipamento"
description: "Hotbar clean 1-9 substituindo a Backpack padrão, slots quadrados com ViewportFrame 3D das ferramentas do Blender, tooltips e equipamento seguro via RemoteEvent."
category: "UI & Menus"
locked: true
---

# Inventário, Hotbar Customizada & Equipamento (Luau `--!strict`)

## Como Substituir a Backpack Padrão por uma Hotbar Profissional
1. **Desative a Backpack padrão no Cliente**:
   ```lua
   local StarterGui = game:GetService("StarterGui")
   pcall(function()
       StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
   end)
   ```
2. **Design da Hotbar Inferior Clean**:
   - `Frame` centralizado na base (`AnchorPoint = (0.5, 1)`, `Position = UDim2.new(0.5, 0, 1, -18)`) com `UIListLayout (Horizontal, Padding=8px)`.
   - 6 a 9 slots quadrados (`64×64`, `UICorner(0, 14)`), número da tecla (`1`..`9`) no canto superior esquerdo, `ViewportFrame` com o modelo 3D da espada/item do Blender no centro, e borda iluminada (`UIStroke` `3px` ciano/dourado + elevação `Y - 6px`) quando selecionado!
3. **Teclas Rápidas + Toque Mobile**:
   - Conecte `UserInputService.InputBegan` (`Enum.KeyCode.One`..`Nine`, ignorando `gameProcessedEvent`) + `MouseButton1Click` no slot para funcionar em PC, Console e Mobile.
4. **Equipamento Seguro**:
   - O Cliente chama `humanoid:EquipTool(tool)` / `humanoid:UnequipTools()` para ferramentas já no `Backpack` (ou dispara `RemoteEvent` validado no servidor para equipamentos customizados de inventário com `Attributes`).
5. **Tooltip Dinâmico**:
   - Ao passar o mouse ou selecionar um item no inventário, exiba card clean com nome, raridade, dano/bônus, botão **Equipar / Desequipar** e **Favoritar (🔒)** para evitar venda acidental!
