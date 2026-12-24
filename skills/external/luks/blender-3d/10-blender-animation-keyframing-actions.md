---
name: Blender Animation, Keyframing & Action Baking for FBX
category: Blender 3D
locked: true
description: Criação de ciclos de animação (Idle, Walk, Run, Attack, Emote), organização em Actions/NLA e baking limpo de constraints para exportação FBX.
---

# Blender Animation, Keyframing & Action Baking (Skill Obrigatória)

- **Taxa padrão Roblox:** Anime em **30 FPS** ou **60 FPS** consistentes (`scene.render.fps = 30`), garantindo loops perfeitos (primeiro e último keyframe idênticos com interpolação suave em ciclos `Idle`, `Walk`, `Run`).
- **Organização por Actions:** Crie uma `Action` nomeada por animação (`Anim_Idle`, `Anim_Walk`, `Anim_Slash`, `Anim_Jump`) e limpe keyframes soltos em ossos de controle não-deformantes.
- **Baking de IK/Constraints:** O Roblox Studio não lê constraints do Blender (`IK`, `CopyRotation`, `TrackTo`). Sempre faça bake dos keyframes finais diretamente nos ossos deformantes (`bake_anim=True` no FBX ou `bpy.ops.nla.bake(..., only_selected=False, visual_keying=True, clear_constraints=False)`).
- **Sem Leaf Bones:** Desative sempre `add_leaf_bones=False` na exportação FBX para evitar ossos extras quebrando o `Animator` do Roblox.
- **Raiz estável:** Em ciclos de locomoção no Roblox (`Walk`/`Run`), anime o personagem no lugar (in-place) sem deslocar permanentemente o `HumanoidRootPart` para frente, pois o movimento é controlado pelo `Humanoid`.
