---
name: Blender UV Unwrapping & Texel Density Mastery
category: Blender 3D
locked: true
description: Abertura de UVs limpa com costuras em hard edges, densidade de texel consistente, margem para mipmaps e empacotamento eficiente para Roblox PBR.
---

# UV Unwrapping & Texel Density Mastery (Skill Obrigatória)

- **Hard Edge = UV Seam:** Sempre marque uma costura (`UV Seam`) onde houver aresta viva (`Sharp` / ângulos próximos de 90°). Isso elimina gradientes escuros e artefatos no baking de Normal Maps.
- **Costuras invisíveis:** Esconda costuras em dobras naturais, parte inferior de props, interior dos braços/pernas ou sob ornamentos.
- **Escala aplicada ANTES do Unwrap:** Jamais abra UVs com `Scale != (1,1,1)` — isso causa esticamento severo de textura. Execute `Ctrl+A -> Scale` antes de `Unwrap` / `Smart UV Project`.
- **Padding / Bleed obrigatório:** Deixe margem entre ilhas UV (mínimo `0.015–0.03` em espaço UV, ~4–8 px em 1024px) para impedir sangramento de cores nos mipmaps distantes do Roblox.
- **Densidade de Texel consistente:** Dê prioridade de área UV para rostos, emblemas e detalhes frontais; partes simétricas podem compartilhar ilhas sobrepostas (deslocando +1 em U durante baking único).
