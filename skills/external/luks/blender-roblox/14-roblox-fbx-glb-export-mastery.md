---
name: Roblox FBX & glTF/GLB Export Mastery
category: Blender → Roblox
locked: true
description: Configurações exatas de exportação .fbx e .glb do Blender para o Roblox Studio 3D Importer e Open Cloud sem ossos fantasmas, escala quebrada ou texturas perdidas.
---

# Roblox FBX & glTF/GLB Export Mastery (Skill Obrigatória)

- **Escolha do formato:**
  - Use **`.fbx`** como padrão ouro para **personagens R15/S15, Skinned Meshes, animações, UGC com Cages e assemblies multi-part**.
  - Use **`.glb` (glTF Binary)** como excelente opção moderna para **props estáticos com materiais PBR embutidos** (`BaseColor`, `Normal`, `Roughness`, `Metallic` empacotados em um único arquivo).
- **Configurações obrigatórias do exportador FBX para Roblox:**
  - `global_scale = 1.0`, `apply_unit_scale = True`, `apply_scale_options = 'FBX_SCALE_ALL'`
  - `axis_forward = '-Z'`, `axis_up = 'Y'`
  - `object_types = {'ARMATURE', 'MESH', 'EMPTY'}` (nunca exporte câmeras ou luzes de estúdio!)
  - `use_mesh_modifiers = True`
  - `add_leaf_bones = False` (CRÍTICO: ossos folha extras corrompem o rig no Roblox)
  - `path_mode = 'COPY'` e `embed_textures = True`
- **Sempre use `blender_export_for_roblox`:** A ferramenta já aplica validação, garante exportação limpa na pasta de exports do Forge Studio AI e reporta tamanho em bytes e contagem exata de triângulos.
