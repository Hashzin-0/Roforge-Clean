---
name: "Ponte Direta Blender → Roblox (EditableMesh & Open Cloud)"
description: "Domínio da ponte direta de geometria Blender -> Roblox Studio: upload PBR .glb via Open Cloud E spawn imediato no Viewport via blender_export_roblox_luau + EditableMesh."
category: "Blender → Roblox"
locked: true
---

# Ponte Direta Blender → Roblox Studio (Zero Falha na Importação!)

## Matriz de Decisão Rápida ao Importar do Blender
1. **Objetivo: Asset permanente com texturas PBR 1K (`SurfaceAppearance`) e `rbxassetid://` na nuvem**
   - Faça bake PBR (`blender_bake_pbr_maps`), reconecte as imagens PNG no material, exporte `.glb` (`blender_export_for_roblox(format="glb")`) dentro da pasta de workspace do usuário.
   - Suba via `open_cloud_invoke(method="POST", endpoint="/assets/v1/assets", files=[{"name":"fileContent","path":"..."}], scopes=["asset:read","asset:write"])`.
   - Faça polling em `GET /assets/v1/operations/{operationId}` até `done == true` e insira com `insert_asset`.
2. **Se `open_cloud_invoke` retornar `"not inside a directory approved for uploads"` ou o usuário quiser ver o modelo 3D AGORA no Viewport**
   - Chame **`blender_export_roblox_luau(name="...", parent_path="workspace", as_tool=false|true)`** no MCP `blender`!
   - Isso converte as malhas do Blender (eixo Z-up → Roblox Y-up preservando normais CCW, cores por material, `Metal`/`Neon`/`Glass`/`Wood`/`Fabric` e `WeldConstraint`) em um script Luau `--!strict` usando `AssetService:CreateEditableMesh()` + `AssetService:CreateMeshPartAsync(Content.fromObject(em))`.
   - Execute o script retornado imediatamente via `execute_luau(datamodel_type="Edit")` no MCP `Roblox_Studio`!
   - Tire um `screen_capture` para confirmar que o modelo 3D apareceu no Viewport com escala e orientação perfeitas!

## Checklist de Qualidade Pós-Importação
- [ ] `PrimaryPart` definida em `Model` (ou `Handle` + `WeldConstraint` em `Tool`).
- [ ] Base apoiada no chão (`PivotTo` limpo, sem enterrar ou flutuar).
- [ ] `CollisionFidelity` otimizado (`Box`/`Hull` para props e armas; `CanCollide = false` em `Tool` parts).
- [ ] Verificação visual final via `screen_capture` + zero erros no `get_console_output`.
