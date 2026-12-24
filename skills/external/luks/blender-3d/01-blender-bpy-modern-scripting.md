---
name: Blender 4.x/5.x Modern bpy & bmesh Scripting
category: Blender 3D
locked: true
description: Scripting profissional em Blender 4.x/5.x usando bpy.data e bmesh sem operadores frágeis (bpy.ops), com liberação de memória e compatibilidade Principled BSDF.
---

# Blender 4.x/5.x Modern `bpy` & `bmesh` Scripting (Skill Obrigatória)

- **Prefira `bpy.data` e `bmesh` em vez de `bpy.ops`:** Operadores dependem de contexto visual e seleção ativa (falham em headless ou viewport fora de foco). Crie meshes com `bpy.data.meshes.new()`, objetos com `bpy.data.objects.new()` e vincule com `bpy.context.collection.objects.link(obj)`.
- **Libere sempre o `bmesh`:** Após construir/editar geometria com `bm = bmesh.new()`, grave com `bm.to_mesh(mesh)`, chame `bm.free()` obrigatoriamente e atualize com `mesh.update()`.
- **Tamanho real de primitivas:** Em `bmesh.ops.create_cube(bm, size=2.0)`, `size=2.0` faz cada semi-eixo igual a `1.0`, simplificando escalas proporcionais em metros/studs.
- **Compatibilidade Principled BSDF (Blender 4.x/5.x):** Nunca use nomes legados do Blender 3.x (como `Subsurface Color` ou `Specular`). Use os sockets modernos (`Base Color`, `Metallic`, `Roughness`, `IOR`, `Alpha`, `Emission Color`, `Emission Strength`, `Normal`) com verificação `if key in bsdf.inputs`.
- **Idempotência de cena:** Nomeie objetos, materiais e coleções de forma clara (`Prop_Sword_Blade`, `Mat_Sword_PBR`) e remova temporários para nunca deixar lixo na cena.
