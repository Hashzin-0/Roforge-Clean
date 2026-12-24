---
name: Blender Mesh Optimization, Decimation & LOD Planning
category: Blender 3D
locked: true
description: Otimização inteligente de polígonos (Decimate, Remesh, LOD0/LOD1/LOD2) para rodar a 60 FPS no Roblox em PC, Mobile e Console.
---

# Mesh Optimization, Decimation & LOD Planning (Skill Obrigatória)

- **Orçamentos recomendados por categoria (Roblox 60 FPS Mobile/PC):**
  - Props pequenos / moedas / frutas / itens coletáveis: **200 – 800 triângulos**
  - Armas / ferramentas / acessórios rígidos UGC: **800 – 3.800 triângulos** (limite rígido UGC = 4.000)
  - Móveis / árvores / decorações de cenário: **500 – 2.500 triângulos**
  - Personagens / criaturas / veículos principais: **4.000 – 15.000 triângulos** (limite rígido por MeshPart = 20.000)
- **Redução sem destruir silhueta:** Use `blender_optimize_mesh` (`Decimate` Collapse com preservação de UVs e arestas sharp) ou dissolva loops internos manualmente; nunca use subdivisão cega em objetos pequenos.
- **Reutilização modular:** Em ambientes grandes, crie 3–5 peças modulares otimizadas (parede, canto, telhado, pilar, rocha) para instanciar no Roblox Studio (o engine faz instancing automático de `MeshId` repetidos!).
- **Limpeza de dados mortos:** Purgue meshes/materiais/imagens órfãos (`bpy.ops.outliner.orphans_purge`) antes de salvar ou exportar.
