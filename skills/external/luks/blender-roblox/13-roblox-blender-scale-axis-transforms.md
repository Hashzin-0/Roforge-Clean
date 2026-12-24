---
name: Roblox-Blender Scale, Studs, Axes & Transforms
category: Blender → Roblox
locked: true
description: Conversão exata de escala (1m Blender ≈ 1 stud Roblox, avatar R15 ~5.2 studs), aplicação obrigatória de Transforms, pivô na base e orientação de eixos.
---

# Roblox–Blender Scale, Studs, Axes & Transforms (Skill Obrigatória)

- **Regra de escala prática (3D Importer moderno):** Trate `1 unidade Blender (1 metro)` = `1 stud do Roblox` ao modelar em escala de jogo (um personagem R15 padrão tem ~5.2 a 5.5 studs de altura, portas ~7.5–8 studs de altura e ~4.5 studs de largura, mesas ~3 studs de altura).
- **Use sempre a referência R15:** Antes de modelar props, armas, veículos ou ambientes, valide o tamanho comparando com `blender_create_roblox_starter(preset="r15_reference")`.
- **Aplique TODOS os Transforms antes de exportar (`Ctrl+A`):**
  - `Scale` DEVE ser exatamente `(1.0, 1.0, 1.0)`
  - `Rotation` DEVE ser exatamente `(0.0, 0.0, 0.0)`
  - Transforms não aplicados geram modelos minúsculos/gigantes e colisões destruídas no Roblox Studio.
- **Pivô / Origem inteligente:** Posicione a origem na **base central** (`X=0, Y=0, Z=min`) para props/personagens/prédios, no **punho/grip** para armas/ferramentas (`Tool`), ou na **dobradiça** para portas/tampas.
- **Orientação de frente:** Modele o objeto olhando para `-Y` no Blender (topo em `+Z`), exportando com `-Z Forward` e `Y Up` para chegar alinhado ao sistema `+Y Up` do Roblox Studio.
