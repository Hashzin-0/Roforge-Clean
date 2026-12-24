---
name: "Roblox Studio MCP End-to-End Pipeline"
description: "Orquestração completa ponta-a-ponta combinando os 15 comandos do Blender MCP com o Roblox Studio MCP (modelagem, PBR bake, QA visual, upload/EditableMesh e scripts Luau)."
category: "Blender → Roblox"
locked: true
---

# Pipeline Completo End-to-End: Blender MCP + Roblox Studio MCP

## Ferramentas Disponíveis (15 Blender MCP + Roblox_Studio MCP)
- **Blender MCP (`blender_*`)**: `blender_get_status`, `blender_launch_studio`, `blender_get_scene_info`, `blender_get_object_info`, `blender_execute_python`, `blender_create_roblox_starter`, `blender_import_reference`, `blender_validate_for_roblox`, `blender_auto_fix_for_roblox`, `blender_optimize_mesh`, `blender_bake_pbr_maps`, `blender_render_preview`, `blender_save_blend`, `blender_export_for_roblox`, `blender_export_roblox_luau`.
- **Roblox Studio MCP (`Roblox_Studio`)**: `list_roblox_studios`, `get_studio_state`, `search_game_tree`, `inspect_instance`, `script_read`, `multi_edit`, `execute_luau`, `open_cloud_invoke`, `insert_asset`, `screen_capture`, `get_console_output`.

## Fluxo Obrigatório de Produção 3D
1. **Verifique o Blender (`blender_get_status`)**: se `bridge_connected == false` e o Blender estiver instalado, chame `blender_launch_studio` ou rode com `allow_headless=true`.
2. **Modele com Qualidade Profissional (`blender_execute_python`)**:
   - Use `bmesh` + modificadores (`Mirror`, `Bevel`, `WeightedNormal`), escala real (`1m = 1 stud`, avatar R15 ≈ `5.2 studs`), silhueta marcante e UVs sem sobreposição.
3. **Texturização PBR Real (Sem Modelos Cinzas)**:
   - Crie materiais Principled BSDF detalhados. Antes de exportar para o Roblox, faça bake de mapas PBR (`blender_bake_pbr_maps`: `ColorMap`, `RoughnessMap`, `MetalnessMap`, `NormalMap` DirectX `-Y`) e conecte as imagens PNG no material para que `.glb` leve todas as texturas embutidas.
4. **Validação + QA Visual Obrigatório**:
   - Rode `blender_validate_for_roblox` (meta: `score == 100`, `ready_for_roblox == true`).
   - Rode `blender_render_preview` e inspecione a imagem renderizada antes de considerar pronto.
5. **Exportação + Importação Real no Roblox Studio**:
   - Exporte `.glb` com `blender_export_for_roblox(format="glb")`.
   - Importe no Roblox Studio via `open_cloud_invoke` (`/assets/v1/assets` + polling `/assets/v1/operations/{id}` + `insert_asset`).
   - Se Open Cloud bloquear a pasta local, execute imediatamente `blender_export_roblox_luau` + `execute_luau` (`EditableMesh`) para colocar a malha 3D real no Viewport sem falhar, e oriente a aprovação da pasta se o usuário quiser texturas PBR na nuvem.
6. **Integração Final no Studio**:
   - Configure `SurfaceAppearance`, `CollisionFidelity` (`Box`/`Hull` para props, `PreciseConvexDecomposition` só quando atravessável), `PivotTo`, `WeldConstraint`/`Motor6D`, scripts `--!strict` e valide com `get_console_output` + `screen_capture`.
