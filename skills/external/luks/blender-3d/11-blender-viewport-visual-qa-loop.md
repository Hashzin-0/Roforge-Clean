---
name: Blender Visual QA & Render Inspection Loop
category: Blender 3D
locked: true
description: Loop obrigatório de verificação visual (blender_render_preview) e auditoria geométrica (blender_validate_for_roblox) antes de exportar qualquer modelo 3D.
---

# Blender Visual QA & Render Inspection Loop (Skill Obrigatória)

- **NUNCA entregue um modelo 3D no escuro:** Após modelar via `blender_execute_python`, execute obrigatoriamente:
  1. `blender_validate_for_roblox` para checar triângulos, escalas, rotações, N-gons, UVs e pesos de ossos.
  2. `blender_auto_fix_for_roblox` caso qualquer problema seja detectado.
  3. `blender_render_preview` para gerar um render PNG em estúdio e inspecionar visualmente (proporções, peças flutuando, interpenetração, silhueta, contraste de cores/materiais).
- **Detecção de defeitos geométricos:** Verifique se todas as subpartes estão corretamente conectadas (sem peças flutuando por erro de coordenada Z), se nada está invertido de ponta-cabeça e se a frente do modelo aponta para o eixo correto (`-Y` no Blender -> `+Z`/`-Z` padronizado na exportação).
- **Refinamento iterativo:** Se o preview revelar proporções simples demais ou falhas visuais, refine a geometria (adicione detalhes secundários, chanfros, proporções mais expressivas e contraste de materiais) antes de exportar para o Roblox Studio.
