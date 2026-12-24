---
name: "Texturas de Pedra, Tijolos, Ruínas & Terreno PBR"
description: "Geração procedural e estilizada de rochas, tijolos, paralelepípedos, ruínas com musgo por normal Z e superfícies tileáveis para cenários e MaterialVariant no Roblox."
category: "Texturas & PBR"
locked: true
---

# Texturas de Pedra, Tijolos, Ruínas & Terreno PBR

## Receita de Rocha & Alvenaria Profissional no Blender
1. **Macro-Fraturas (Voronoi `DISTANCE_TO_EDGE`) + Micro-Grão (`Noise`)**:
   - Combine `Voronoi Texture (Feature='DISTANCE_TO_EDGE', Scale=4..8)` para fissuras/blocos com `Noise Texture (Scale=24, Detail=10, Roughness=0.65)` para porosidade mineral.
   - Use `ColorRamp` apertado (`0.02 -> 0.08`) nas bordas do Voronoi para cavar juntas de argamassa ou rachaduras profundas no `Bump` (`Strength=0.35..0.55`).
2. **Musgo / Neve / Poeira Automática nas Faces Voltadas para Cima**:
   - Conecte `Geometry.Normal` -> `Separate XYZ (Z)` -> `MapRange (0.55..0.85 -> 0..1)` multiplicado por um `Noise Texture` orgânico para pintar musgo verde (`#3E6B35`, `Roughness=0.85`) ou neve (`#DDE8F5`, `Roughness=0.45`) apenas no topo das pedras!
3. **Alvenaria & Tijolos (`ShaderNodeTexBrick`)**:
   - Use `Brick Texture` com `Mortar Smooth=0.25`, leve distorção de vetor (`Noise * 0.03` somado ao `Vector`) para quebrar linhas perfeitamente retas e dar aspecto artesanal/estilizado.
4. **Parâmetros PBR para Roblox**:
   - `Metallic = 0.0`.
   - Pedra seca: `Roughness = 0.72 – 0.92`.
   - Pedra molhada / caverna: `Roughness = 0.25 – 0.45` nas áreas úmidas (máscara por altura `Z` baixa).
   - Para pisos e paredes grandes no Roblox, prefira `MaterialVariant` com textura **seamless (tileável)** e `StudsPerTile = 8..16` para evitar repetição visível e economizar VRAM!
