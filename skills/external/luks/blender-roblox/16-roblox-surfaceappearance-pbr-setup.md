---
name: Roblox SurfaceAppearance, PBR & MaterialVariant Setup
category: Roblox Studio
locked: true
description: Configuração profissional de SurfaceAppearance (ColorMap, NormalMap DirectX, RoughnessMap, MetalnessMap, EmissiveMap) e MaterialVariant reutilizáveis no Roblox Studio.
---

# Roblox `SurfaceAppearance`, PBR & `MaterialVariant` (Skill Obrigatória)

- **`SurfaceAppearance` em `MeshPart`:**
  - Crie um filho `SurfaceAppearance` dentro de cada `MeshPart` importado do Blender.
  - Mapeie os Asset IDs dos mapas bakeados do Blender: `ColorMap`, `NormalMap` (DirectX `-Y`), `RoughnessMap`, `MetalnessMap` e `EmissiveMap` (quando houver partes luminosas).
  - Configure `AlphaMode` corretamente: `Overlay` (permite tintar via `MeshPart.Color` sobre áreas transparentes do `ColorMap`) ou `Transparency` (para recortes de folhas/grades/vidros).
- **`MaterialVariant` para superfícies repetíveis:** Para pisos, paredes, madeira, tijolo e terreno reutilizados em dezenas de peças, crie um `MaterialVariant` dentro de `MaterialService` sobrescrevendo um `BaseMaterial` (ex.: `SmoothPlastic`, `WoodPlanks`, `Slate`) com `StudsPerTile` padronizado (4–12 studs).
- **Consistência visual:** Nunca misture `MeshPart.TextureID` legado com `SurfaceAppearance` ao mesmo tempo (o `SurfaceAppearance` prevalece e pode gerar confusão em scripts).
