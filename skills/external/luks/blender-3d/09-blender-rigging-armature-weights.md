---
name: Blender Rigging, Armatures & 4-Bone Weight Painting
category: Blender 3D
locked: true
description: Construção de armatures limpas em T-Pose/A-Pose, pivôs anatômicos, weight painting suave e limite estrito de 4 influências de ossos por vértice.
---

# Blender Rigging, Armatures & 4-Bone Weight Painting (Skill Obrigatória)

- **Pose neutra obrigatória:** Modele e faça rig de personagens/criaturas em **A-Pose** ou **T-Pose** simétrica, com dedos ligeiramente separados e pés apoiados exatamente em `Z = 0`.
- **Raiz em `(0, 0, 0)`:** O osso raiz (`Root` / `HumanoidRootPart`) e o objeto `Armature` devem ficar em `(0, 0, 0)` com `Rotation = (0,0,0)` e `Scale = (1,1,1)` aplicados.
- **LIMITE RÍGIDO DO ROBLOX — MÁXIMO 4 OSSOS POR VÉRTICE:** Cada vértice só pode ser influenciado por no máximo **4 vertex groups** com peso > 0. Sempre execute `bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)` seguido de `bpy.ops.object.vertex_group_normalize_all()`.
- **Nomenclatura limpa e consistente:** Nunca deixe ossos com nomes genéricos (`Bone.001`) em personagens finais; use convenção R15 oficial ou nomes descritivos sem caracteres especiais.
- **Teste de amplitude extrema:** Dobre joelhos/cotovelos entre 90° e 130° no Pose Mode para conferir se não há colapso ou rasgo de malha antes de exportar.
