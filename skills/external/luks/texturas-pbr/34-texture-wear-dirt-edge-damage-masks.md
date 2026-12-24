---
name: "Desgaste, Sujeira, Ferrugem & Edge Wear Procedural"
description: "Máscaras inteligentes de desgaste em bordas (Pointiness), acúmulo de sujeira em cavidades (AO), ferrugem por altura Z e variação orgânica para props com cara de AAA."
category: "Texturas & PBR"
locked: true
---

# Desgaste, Sujeira, Ferrugem & Edge Wear Procedural

## As 3 Máscaras que Transformam um Modelo "Limpo Demais" em Asset AAA
1. **Edge Wear (Desgaste de Quinas)**:
   - Use `Geometry.Pointiness` (ou `Bevel` + dot product com `Geometry.Normal`) misturado com `Noise Texture (Scale=18, Detail=6)` via `Math (Multiply)` + `ColorRamp`.
   - Nas bordas desgastadas de armas/armaduras pintadas: revele o metal brilhante por baixo (`Metallic -> 0.95`, `Roughness -> 0.22`, `Base Color -> aço claro`)!
2. **Cavity Dirt / Grime (Sujeira em Frestas)**:
   - Use `Ambient Occlusion (Inside=False, Samples=16, Distance=0.22)` invertido (`1 - AO`) multiplicado por `Noise Texture (Scale=12)`.
   - Onde a máscara for alta: escureça a `Base Color`, suba `Roughness` para `0.85` e derrube `Metallic` para `0.0` (sujeira nunca brilha como metal!).
3. **Ground Gradient / Lama / Ferrugem por Altura Z**:
   - `Texture Coordinate.Generated` -> `Separate XYZ (Z)` -> `MapRange (0.0..0.28 -> 1.0..0.0)` quebrado por `Noise Texture` para simular lama/poeira na base de pilares, rodas, botas e estátuas!
4. **Regra de Equilíbrio Estilizado vs Realista**:
   - Em jogos estilizados/arcade do Roblox, mantenha o desgaste **limpo e legível** (bordas claras + cavidades levemente mais escuras, sem ruído de alta frequência sujo que vira "formigueiro" em telas mobile).
   - Em jogos realistas/RPG/FPS, combine micro-arranhões, oxidação nas juntas e variação forte de `Roughness` (`0.18` a `0.88`) para criar contraste especular dramático no `Lighting.Technology = Future`.
