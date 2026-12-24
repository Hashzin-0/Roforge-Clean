---
name: Blender Organic Sculpting & Game Retopology
category: Blender 3D
locked: true
description: Fluxo profissional de escultura estilizada/orgânica (personagens, animais, criaturas) e retopologia limpa em quads pronta para deformação e baking.
---

# Organic Sculpting & Game Retopology (Skill Obrigatória)

- **Fluxo High-Poly -> Low-Poly:** Construa formas orgânicas com boa massa e ritmo visual (cabeça, tronco, membros, cauda, orelhas), depois gere a malha low-poly limpa focada na silhueta.
- **Fluxo de loops para deformação:** Em personagens e animais, mantenha anéis contínuos (`edge loops`) concêntricos nos olhos, boca, ombros, cotovelos, quadris e joelhos — mínimo de 3 loops por articulação para dobrar sem colapsar.
- **Retopologia sem desperdício:** Dissolva loops redundantes em superfícies planas e concentre densidade onde a curva muda a silhueta ou onde haverá deformação de rig.
- **Aderência High-to-Low:** A malha retopologizada deve envolver firmemente o high-poly (`Shrinkwrap`) para que os raios de baking de Normal Map não falhem nem produzam manchas.
- **Água-estanque (Watertight):** Feche buracos e elimine arestas não-manifold (`Select Non-Manifold`) antes do UV unwrap.
