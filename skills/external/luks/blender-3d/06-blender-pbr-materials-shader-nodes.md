---
name: Blender PBR Materials & Stylized Shader Nodes
category: Blender 3D
locked: true
description: Criação de materiais PBR realistas e estilizados no Principled BSDF (Color, Roughness, Metallic, Normal, Emission) compatíveis com Roblox SurfaceAppearance.
---

# PBR Materials & Stylized Shader Nodes (Skill Obrigatória)

- **Pipeline compatível com Roblox:** O Roblox Studio **não importa nós procedurais do Blender diretamente** — toda aparência final precisa se traduzir em um conjunto limpo de mapas PBR (`ColorMap`, `NormalMap`, `RoughnessMap`, `MetalnessMap`, `EmissiveMap`) ou textura base no Principled BSDF.
- **Estética PBR Estilizada (Top Games Roblox):** Combine cores vibrantes e leitura limpa com variação sutil de `Roughness` (ex.: madeira fosca `0.65–0.85`, pedra `0.75–0.92`, ouro/aço `Metallic = 0.85–1.0` e `Roughness = 0.22–0.42`, gemas brilhantes com `Emission` controlada).
- **Regra do Albedo seguro:** Evite preto puro (`0,0,0`) e branco estourado (`1,1,1`) no `Base Color`; mantenha entre `0.04` e `0.85` linear para que a iluminação `Future`/`ShadowMap` do Roblox não estoure nem mate o contraste.
- **Color Space rigoroso:** `Base Color` / `Emission` em `sRGB`; `Roughness`, `Metallic`, `Normal` e `AO` SEMPRE em `Non-Color`.
- **Um material PBR principal por MeshPart:** Evite dezenas de slots de material no mesmo objeto — agrupe em um atlas PBR limpo ou separe objetos por material quando precisar de `SurfaceAppearance` distinta no Roblox.
