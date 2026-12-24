---
name: "Texturas de Madeira, Tábuas & Casca Orgânica PBR"
description: "Criação procedural e estilizada de madeira, tábuas medievais, cabos de armas, barris e casca de árvore com veios alongados, nós e normal maps limpos para Roblox."
category: "Texturas & PBR"
locked: true
---

# Texturas de Madeira, Tábuas & Casca Orgânica PBR

## Anatomia de uma Madeira Convincente (Blender Shader Nodes)
1. **Veios Alongados no Eixo Correto**:
   - Use `TexCoord.Object` -> `Mapping` com escala assimétrica `(1.0, 1.0, 9.0)` (alinhada ao comprimento da tábua/cabo) entrando em `Wave Texture (Bands, Distortion=6.5, Detail=6, Detail Scale=2.0)` misturado com `Noise Texture (Scale=4, Distortion=1.2)`.
2. **Paleta de Madeira Rica (Sem Marrom Morto)**:
   - **Carvalho Medieval**: sombra `#3D2414`, meio `#6E4325`, veio claro `#9A663B`.
   - **Madeira Encantada / Fantasia**: sombra `#2A1C3D`, meio `#4D326B`, veio claro `#7D5BA6`.
   - **Madeira Envelhecida / Docas**: sombra `#44403C`, meio `#6B655D`, veio seco `#8E877B`.
3. **Roughness e Bump Físicos**:
   - `Metallic = 0.0` SEMPRE!
   - `Roughness` entre `0.58` (madeira envernizada/cabo polido) e `0.88` (casca de árvore / madeira bruta).
   - `Bump (Strength=0.18..0.30)` ligado aos veios para criar sulcos que reagem à luz no `NormalMap` DirectX (`-Y`).
4. **Dica para Tábuas Modulares e Cabos**:
   - Em cabos de espada/machado ou barris, adicione chanfros reais (`Bevel`) entre tábuas + `AmbientOcclusion` nas junções; no Roblox, isso cria profundidade dramática mesmo com baixo polígono.
5. **Bake para Roblox**:
   - Converta para PNG 1024×1024 (`ColorMap`, `RoughnessMap`, `NormalMap`) e empacote no `.glb` ou aplique em `MaterialVariant` (`BaseMaterial = Enum.Material.WoodPlanks`).
