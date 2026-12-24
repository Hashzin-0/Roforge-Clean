---
name: "Conversão de Shader Nodes Procedurais para Bake PBR"
description: "Pipeline exato para converter shaders procedurais do Blender (Noise, Voronoi, ColorRamp) em imagens PNG bakeadas e empacotadas no .glb sem perder cor ou brilho no Roblox."
category: "Texturas & PBR"
locked: true
---

# Conversão de Shader Nodes Procedurais → Bake PBR (Zero Modelo Cinza!)

## Por que Modelos Procedurais Chegam Cinzas no Roblox Studio
Formatos `.glb` e `.fbx` **NÃO exportam nós procedurais do Blender** (`Noise Texture`, `Voronoi`, `ColorRamp`, `Mix`, `Ambient Occlusion`, `Geometry`). Se você exportar um material procedural direto sem assar (bake) em imagens PNG, o Roblox Studio recebe apenas um cinza chapado!

## Fluxo Obrigatório (Sempre Executar Antes de Exportar `.glb`)
1. **Garanta UV Map Limpo**:
   - Verifique `len(obj.data.uv_layers) > 0`; se faltar ou houver sobreposição, rode `Smart UV Project (angle_limit=1.15, island_margin=0.02)`.
2. **Execute o Bake PBR DirectX Completo**:
   - Chame `blender_bake_pbr_maps(object_name=..., prefix=..., resolution=1024)`.
   - Isso gera automaticamente 4 PNGs prontos para Roblox:
     - `*_ColorMap.png` (sRGB, com `Metallic` zerado temporariamente para metais não saírem pretos!)
     - `*_RoughnessMap.png` (Non-Color)
     - `*_MetalnessMap.png` (Non-Color via passe `EMIT` real!)
     - `*_NormalMap_DirectX.png` (Non-Color, canal verde `-Y` nativo do Roblox!)
3. **Reconecte as Imagens PNG no Material de Exportação**:
   ```python
   import bpy
   mat = bpy.data.materials.new("Roblox_Export_PBR")
   mat.use_nodes = True
   nt = mat.node_tree
   bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

   def load_tex(path, non_color=False):
       node = nt.nodes.new("ShaderNodeTexImage")
       img = bpy.data.images.load(path, check_existing=True)
       if non_color:
           img.colorspace_settings.name = "Non-Color"
       node.image = img
       return node

   nt.links.new(load_tex(color_png, False).outputs["Color"], bsdf.inputs["Base Color"])
   nt.links.new(load_tex(metal_png, True).outputs["Color"], bsdf.inputs["Metallic"])
   nt.links.new(load_tex(rough_png, True).outputs["Color"], bsdf.inputs["Roughness"])
   nmap = nt.nodes.new("ShaderNodeNormalMap")
   nt.links.new(load_tex(normal_png, True).outputs["Color"], nmap.inputs["Color"])
   nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
   ```
4. **Exporte `.glb` com Imagens Empacotadas**:
   - Chame `blender_export_for_roblox(format="glb")` — o `.glb` carrega todas as 4 texturas PNG embutidas e o Roblox Studio cria o `SurfaceAppearance` automaticamente na importação!
