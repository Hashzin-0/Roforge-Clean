---
name: Blender Geometry Nodes Procedural Asset Creation
category: Blender 3D
locked: true
description: Criação procedural de ambientes modulares, cercas, árvores, pedras, cristais e construções com GeometryNodeTree e Realize Instances para exportação.
---

# Geometry Nodes Procedural Asset Creation (Skill Obrigatória)

- **Quando usar Geometry Nodes:** Ideal para kits modulares (cercas, pilares, telhas, pontes, árvores estilizadas, formações de cristais/rochas, prateleiras repetitivas) gerados rapidamente com variações paramétricas via `bpy.data.node_groups.new(..., 'GeometryNodeTree')`.
- **Regra crítica pré-Roblox (`Realize Instances`):** O exportador `.fbx`/`.glb` **ignora ou perde instâncias virtuais** de Geometry Nodes que não foram realizadas! Sempre coloque um nó `GeometryNodeRealizeInstances` antes do `Group Output` e atribua o material explicitamente via `GeometryNodeSetMaterial`.
- **Orçamento de polígonos procedural:** Controle densidade de distribuição (`Poisson Disk`), segmentos de curvas (`CurveToMesh` com perfis de 6–12 lados) e verifique a contagem total de triângulos com `blender_validate_for_roblox` antes de exportar.
- **UVs procedurais:** Ao gerar malhas procedurais (como `CurveToMesh` ou `MeshGrid`), grave atributo UV (`StoreNamedAttribute` tipo `FLOAT2`, domínio `CORNER`, nome `"UVMap"`) para garantir texturização limpa no Roblox.
