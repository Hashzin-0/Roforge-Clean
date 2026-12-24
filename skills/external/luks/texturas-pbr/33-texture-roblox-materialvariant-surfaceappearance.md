---
name: "Roblox SurfaceAppearance & MaterialVariant Avançado"
description: "Domínio completo de SurfaceAppearance (Overlay, Transparency, tintagem dinâmica por Color) e MaterialService/MaterialVariant para texturas PBR customizadas em escala."
category: "Texturas & PBR"
locked: true
---

# Roblox `SurfaceAppearance` & `MaterialVariant` Avançado

## 1. `SurfaceAppearance` em `MeshPart`
- **`AlphaMode = Enum.AlphaMode.Overlay`**:
  - Permite **recolorir dinamicamente** o modelo usando `MeshPart.Color`! Onde o `ColorMap` tem Alpha transparente (`0`), aparece a cor da `MeshPart`; onde Alpha é `1`, aparece a textura pintada. Perfeito para times, raridades de pets/ovos e skins de armas sem subir 10 texturas diferentes!
- **`AlphaMode = Enum.AlphaMode.Transparency`**:
  - Usa o canal Alpha do `ColorMap` para recortes de folhas, tecidos rasgados, grades e vidros.
- **Mapeamento Direto dos 4 Mapas do Blender**:
  - `ColorMap`: `*_ColorMap.png` (sRGB)
  - `MetalnessMap`: `*_MetalnessMap.png` (linear grayscale)
  - `RoughnessMap`: `*_RoughnessMap.png` (linear grayscale)
  - `NormalMap`: `*_NormalMap_DirectX.png` (DirectX `-Y` obrigatório — OpenGL `+Y` inverte relevos!)

## 2. `MaterialVariant` via `MaterialService` (Pisos, Paredes & Terreno)
```lua
--!strict
local MaterialService = game:GetService("MaterialService")

local variant = Instance.new("MaterialVariant")
variant.Name = "ArcaneStoneBrick"
variant.BaseMaterial = Enum.Material.Brick
variant.ColorMap = "rbxassetid://0" -- substituir pelo Asset ID subido
variant.NormalMap = "rbxassetid://0"
variant.RoughnessMap = "rbxassetid://0"
variant.StudsPerTile = 10
variant.MaterialPattern = Enum.MaterialPattern.Organic -- reduz repetição visual!
variant.Parent = MaterialService
```
- Use `Enum.MaterialPattern.Organic` em rochas, grama e tijolos para eliminar o padrão repetitivo de grade em mapas grandes!
- Para aplicar em peças: `part.Material = Enum.Material.Brick; part.MaterialVariant = "ArcaneStoneBrick"`.
