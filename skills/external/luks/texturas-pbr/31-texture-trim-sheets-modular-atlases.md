---
name: "Trim Sheets & Texture Atlases Modulares (60 FPS)"
description: "Empacotamento de múltiplos props e kits de cenário em 1 único Atlas/Trim Sheet 1024x1024 para reduzir draw calls e manter 60 FPS no mobile e PC do Roblox."
category: "Texturas & PBR"
locked: true
---

# Trim Sheets & Texture Atlases Modulares (Blender → Roblox)

## Por que Trim Sheets & Atlases São Essenciais no Roblox
- Cada `SurfaceAppearance` diferente cria até 4 texturas (Color, Roughness, Metalness, Normal) na memória de vídeo (VRAM). Em celulares, dezenas de texturas 1K separadas causam quedas de FPS e texturas borradas.
- Com um **Trim Sheet** ou **Texture Atlas**, 10 a 20 props compartilham **1 único conjunto PBR 1024×1024** (`1 SurfaceAppearance` reutilizado!).

## Como Montar um Trim Sheet / Atlas no Blender
1. **Divisão em Faixas Horizontais (Trim Sheet)**:
   - Divida o espaço UV `[0..1]` horizontalmente em faixas úteis:
     - `V = 0.00..0.25`: Pedra / Alvenaria base
     - `V = 0.25..0.50`: Madeira / Tábuas com pregos
     - `V = 0.50..0.75`: Moldura metálica com rebites & chanfros
     - `V = 0.75..1.00`: Ornamentos dourados / faixas emissivas
   - As faixas repetem infinitamente em `U` (horizontal) — ótimo para muros, pilares, portas, telhados e pontes!
2. **Atlas Multi-Peças (Unificar Materiais de 1 Arma/Prop)**:
   - Quando 1 modelo tem várias partes (ex.: lâmina, guarda, cabo, gema), una ou empacote todas as UVs em um único UV Map sem sobreposição (`margin = 0.02`, equivalente a `~16px` em 1024×1024).
   - Faça bake com `blender_bake_pbr_maps(resolution=1024)` e atribua **1 único material final** com os 4 PNGs bakeados antes de exportar `.glb`!
3. **Zero Texture Bleed**:
   - Sempre deixe `bake.margin = 16` pixels e `island_margin >= 0.015` para que mipmaps distantes nunca vazem cor de uma ilha para outra.
