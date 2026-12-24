---
name: Blender Texture Baking Pipeline (DirectX PBR for Roblox)
category: Blender 3D
locked: true
description: Baking de ColorMap, NormalMap DirectX (-Y), RoughnessMap, MetalnessMap e AO em PNGs 512–2048px prontos para Roblox SurfaceAppearance.
---

# Texture Baking Pipeline — DirectX PBR for Roblox (Skill Obrigatória)

- **Normal Map DirectX obrigatório:** O Roblox Studio usa convenção **DirectX (`-Y` no canal Verde)**, enquanto o padrão do Blender é OpenGL (`+Y`). Sempre configure `scene.render.bake.normal_g = 'NEG_Y'` (ou inverta o canal verde) ao fazer bake de Normal Map para Roblox!
- **Resoluções ideais:** Use `512x512` para props pequenos/móveis, `1024x1024` para armas, personagens e props heróis, e `2048x2048` apenas para assets centrais ou atlas grandes (evita consumo excessivo de VRAM no mobile).
- **Bake de Albedo puro (sem luz da cena):** Ao fazer bake de `DIFFUSE`, desative `use_pass_direct` e `use_pass_indirect`, deixando apenas `use_pass_color = True` (com `Metallic` temporariamente em 0 se necessário para evitar áreas pretas no diffuse bake).
- **Cage / Ray Extrusion:** Em bakes High-to-Low, use uma malha `Cage` ligeiramente inflada ou configure `cage_extrusion` e `max_ray_distance` para evitar manchas amarelas/azuis nos cantos.
- **Nomenclatura padronizada:** Salve como `<Asset>_ColorMap.png`, `<Asset>_NormalMap.png`, `<Asset>_RoughnessMap.png`, `<Asset>_MetalnessMap.png` e `<Asset>_EmissiveMap.png`.
