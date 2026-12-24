---
name: "Texturas Estilizadas & Hand-Painted PBR"
description: "Receitas profissionais de textura estilizada (estilo Roblox top games, Pet Simulator, RPG fantasia): gradiente vertical, cavity AO, destaque de bordas e paleta saturada limpa."
category: "Texturas & PBR"
locked: true
---

# Texturas Estilizadas & Hand-Painted PBR (Blender → Roblox)

## Princípios Visuais que Fazem Modelos 3D "Saltarem" no Roblox
1. **Gradiente de Luminância Vertical (Top-Light Gradient)**:
   - Base mais escura e fria (sombra de contato em `Z` baixo) subindo para topo mais claro e quente (`Z` alto). Isso dá leitura tridimensional instantânea mesmo sob iluminação `Voxel`/`ShadowMap`.
2. **Destaque de Bordas (Edge Highlight) + Cavidades Escuras (Ambient Occlusion)**:
   - Use `ShaderNodeAmbientOcclusion` (`samples=16`, `distance=0.25`) multiplicado sobre a `Base Color` para escurecer frestas, parafusos e encaixes.
   - Use `ShaderNodeNewGeometry` (`Pointiness`) filtrado por `ColorRamp` (`0.48 -> 0.56`) para iluminar quinas vivas como pintura manual estilizada.
3. **Roughness Estilizada (Sem Plástico Genérico)**:
   - Nunca deixe `Roughness` chapada em `0.5`. Misture `Noise Texture` suave (`Scale=6..14`, `Detail=4`) mapeada entre `0.32` e `0.62` (ou `0.15..0.35` em itens brilhantes/gemas/cartoony).
4. **Saturação Controlada**:
   - Evite preto puro `(0,0,0)` e branco estourado `(1,1,1)`; mantenha Albedo entre sRGB `0.06` e `0.85` para não estourar com o `BloomEffect` e `ACES` tonemapping do Roblox.

## Receita `bpy` Pronta (Shader Estilizado Bakeável)
```python
import bpy

def create_stylized_pbr_mat(name, base_dark, base_light, edge_tint, metallic=0.0, rough_min=0.35, rough_max=0.62):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Vertical gradient via Generated Z
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    grad = nt.nodes.new("ShaderNodeValToRGB")
    grad.color_ramp.elements[0].position = 0.1
    grad.color_ramp.elements[0].color = (*base_dark, 1.0)
    grad.color_ramp.elements[1].position = 0.9
    grad.color_ramp.elements[1].color = (*base_light, 1.0)
    nt.links.new(tex_coord.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], grad.inputs["Fac"])

    # AO cavity darkening
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.3
    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.55
    nt.links.new(grad.outputs["Color"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])

    # Subtle edge highlight via Geometry Pointiness
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.50
    edge_ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    edge_ramp.color_ramp.elements[1].position = 0.57
    edge_ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    mix_edge = nt.nodes.new("ShaderNodeMix")
    mix_edge.data_type = "RGBA"
    mix_edge.inputs["B"].default_value = (*edge_tint, 1.0)
    nt.links.new(edge_ramp.outputs["Color"], mix_edge.inputs["Factor"])
    nt.links.new(mix_ao.outputs["Result"], mix_edge.inputs["A"])
    nt.links.new(mix_edge.outputs["Result"], bsdf.inputs["Base Color"])

    # Subtle roughness breakup
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 10.0
    noise.inputs["Detail"].default_value = 4.0
    map_r = nt.nodes.new("ShaderNodeMapRange")
    map_r.inputs["To Min"].default_value = rough_min
    map_r.inputs["To Max"].default_value = rough_max
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], map_r.inputs["Value"])
    nt.links.new(map_r.outputs["Result"], bsdf.inputs["Roughness"])
    return mat
```
- **Obrigatório antes de exportar para Roblox**: faça bake com `blender_bake_pbr_maps` e reconecte as imagens PNG no Principled BSDF antes de exportar `.glb`!
