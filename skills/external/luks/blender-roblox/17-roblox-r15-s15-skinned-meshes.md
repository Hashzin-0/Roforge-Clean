---
name: Roblox R15/S15 Skinned Meshes & Custom Characters
category: Roblox Studio
locked: true
description: Estrutura canônica de ossos R15/S15, Skinned Meshes (MeshPart + Bone), HumanoidRootPart, HipHeight e compatibilidade total com animações do Roblox.
---

# Roblox R15/S15 Skinned Meshes & Custom Characters (Skill Obrigatória)

- **Hierarquia R15 padrão para compatibilidade nativa:**
  - `HumanoidRootPart` -> `LowerTorso` -> `UpperTorso` -> `Head`
  - Braços: `LeftUpperArm` -> `LeftLowerArm` -> `LeftHand` (e `Right*`)
  - Pernas: `LeftUpperLeg` -> `LeftLowerLeg` -> `LeftFoot` (e `Right*`)
- **Skinned Mesh contínuo (S15 / Criaturas / Pets):** Uma única `MeshPart` deformada por instâncias `Bone` filhas (geradas automaticamente pelo 3D Importer ao importar `.fbx` com `Armature` e `Vertex Groups` limitados a 4 ossos por vértice).
- **Checklist pós-importação no Roblox Studio:**
  - Confirme `Model.PrimaryPart = HumanoidRootPart`.
  - Ajuste `Humanoid.HipHeight` conforme a altura real das pernas do modelo para o personagem não afundar nem flutuar sobre o chão.
  - Garanta `Massless = true` em acessórios/armaduras extras para não desbalancear a física do `Humanoid`.
  - Sempre reproduza animações usando `Humanoid:WaitForChild("Animator"):LoadAnimation(anim)` (nunca `Humanoid:LoadAnimation()` depreciado).
