---
name: Roblox CollisionFidelity, RenderFidelity & Physics Optimization
category: Roblox Studio
locked: true
description: Configuração correta de CollisionFidelity (Box, Hull, PreciseConvexDecomposition), RenderFidelity, CastShadow, CanQuery e CanTouch em MeshParts importados.
---

# Roblox `CollisionFidelity`, `RenderFidelity` & Physics Optimization (Skill Obrigatória)

- **Escolha cirúrgica de `CollisionFidelity` em todo `MeshPart`:**
  - `Box`: Use para props pequenos, decoração, moedas, arbustos, detalhes visuais e obstáculos retangulares (custo de física quase zero!).
  - `Hull`: Use para pedras, troncos, barris, móveis e veículos sólidos sem passagens internas.
  - `PreciseConvexDecomposition`: Use **APENAS** quando o jogador precisa caminhar **por dentro ou atravessar aberturas** (arcos, túneis, portas vazadas, pontes curvas, arenas côncavas). Nunca aplique em centenas de props decorativos!
- **Otimização de propriedades em props puramente visuais:**
  - Em folhagens, detalhes finos, partículas sólidas ou enfeites fora do alcance do jogador: defina `CanCollide = false`, `CanTouch = false`, `CanQuery = false` e desative `CastShadow` em micro-props para ganhar muito FPS no mobile.
- **`RenderFidelity`:** Use `Automatic` ou `Performance` para cenários distantes e `Precise` apenas em hero assets (armas em primeira pessoa, personagens principais, peças com texto/recorte fino).
- **DoubleSided:** Evite deixar `DoubleSided = true` como "remendo" para normais invertidas — corrija as normais no Blender (`blender_auto_fix_for_roblox`) e use `DoubleSided = true` somente em folhas, capas ou bandeiras finas intencionais.
