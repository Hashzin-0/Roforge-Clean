---
name: Blender Hard-Surface Modeling & Clean Shading
category: Blender 3D
locked: true
description: Modelagem hard-surface para armas, props, veículos e equipamentos com bevels controlados, support loops, weighted normals e silhueta forte.
---

# Blender Hard-Surface Modeling & Clean Shading (Skill Obrigatória)

- **Silhueta primeiro (Blockout -> Medium -> Micro):** Bloqueie proporções macro antes de adicionar chanfros e parafusos; valide a leitura da silhueta à distância de jogo do Roblox (10–30 studs).
- **Bevels controlados em vez de Subdivision pesado:** Prefira `Bevel` de 1 a 3 segmentos com `clamp_overlap=True` e `harden_normals` / `Weighted Normal` para manter o polycount baixo (game-ready) com reflexos especulares limpos.
- **Zero N-gons em áreas curvas:** Faces com 5+ vértices quebram o shading na triangulação do Roblox. Use quads limpos e corte arestas de suporte (`inset` / `loop cut`) ao redor de recortes booleanos.
- **Separação funcional por peça:** Separe partes móveis (gatilho, roda, tampa, porta, lâmina energizada) em objetos distintos com pivô exato na articulação para animar facilmente via `Motor6D` ou `TweenService` no Roblox.
- **Sem faces internas ocultas:** Delete faces que jamais serão vistas pelo jogador (ex.: base colada no chão ou interior fechado) para economizar triângulos e espaço de UV.
