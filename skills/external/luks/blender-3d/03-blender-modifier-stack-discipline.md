---
name: Blender Non-Destructive Modifier Stack Discipline
category: Blender 3D
locked: true
description: Ordem correta da pilha de modificadores não-destrutivos (Mirror, Array, Solidify, Boolean, Bevel, Subdivision, Weighted Normal) e preparação pré-exportação.
---

# Non-Destructive Modifier Stack Discipline (Skill Obrigatória)

- **Ordem canônica da pilha de modificadores:**
  1. `Mirror` (com `use_clip=True` e `merge_threshold=0.001`)
  2. `Array` / `Curve`
  3. `Solidify` (espessura real — Roblox rejeita planos sem volume quando não são folhagens `DoubleSided`)
  4. `Boolean` (solver `EXACT` ou `FAST` limpo, ocultando o cutter da renderização/exportação)
  5. `Bevel` (`limit_method='ANGLE'`, ~30°–35°, 2 segmentos)
  6. `Subdivision` (apenas se necessário e respeitando o orçamento de triângulos)
  7. `Weighted Normal` (com `keep_sharp=True`)
- **Limpeza pré-exportação:** Antes de exportar `.fbx`/`.glb` para o Roblox Studio, certifique-se de que os modificadores de modelagem sejam aplicados corretamente (mantendo apenas `Armature` para malhas com rig!) e oculte/remova objetos cutters booleanos da coleção de exportação.
- **Evite geometria coplanar:** Nunca deixe faces booleanas exatamente no mesmo plano (causa z-fighting e furos não-manifold).
