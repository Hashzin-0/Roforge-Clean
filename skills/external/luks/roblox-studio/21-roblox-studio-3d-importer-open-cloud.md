---
name: "Roblox Studio 3D Importer, Open Cloud & EditableMesh Import"
description: "Fluxo exato e infalível para importar modelos 3D do Blender no Roblox Studio via Open Cloud `/assets/v1/assets` + `insert_asset` E ponte instantânea `EditableMesh`."
category: "Blender → Roblox"
locked: true
---

# Importação Real Blender → Roblox Studio (Open Cloud + EditableMesh)

## Regra de Ouro (NUNCA deixar o usuário travado)
Quando o usuário pedir para importar um modelo do Blender para o Roblox Studio, siga **exatamente** este fluxo em 2 vias:

### Via 1 (Principal — Modelo `.glb` com Texturas PBR `SurfaceAppearance` e Asset ID Permanente)
1. **Antes de exportar do Blender**:
   - Se os materiais usarem nós procedurais (`Noise`, `Voronoi`, `ColorRamp`, etc.) sem `Image Texture`, faça **bake PBR** (`blender_bake_pbr_maps`) e conecte as imagens PNG bakeadas no `Principled BSDF` para que o modelo **nunca chegue cinza** no Roblox Studio.
   - Exporte em `.glb` (`blender_export_for_roblox(format="glb")`) preferencialmente dentro da pasta de workspace do projeto (`<workspace>/roblox_exports/<nome>.glb`), pois pastas dentro do workspace costumam ser aprovadas para upload.
2. **Descubra o `studio_id` e o criador (`userId` ou `groupId`)** via `Roblox_Studio` MCP:
   - Chame `list_roblox_studios`.
   - Execute `execute_luau` (`datamodel_type="Edit"`):
     ```lua
     local StudioService = game:GetService("StudioService")
     return {
         userId = StudioService:GetUserId(),
         creatorType = tostring(game.CreatorType),
         creatorId = game.CreatorId,
         placeId = game.PlaceId,
     }
     ```
   - Se `creatorType == "Enum.CreatorType.Group"`, use `"creator": {"groupId": "<creatorId>"}`; caso contrário use `"creator": {"userId": "<userId>"}`.
3. **Upload via `open_cloud_invoke`**:
   - `method: "POST"`, `endpoint: "/assets/v1/assets"`, `scopes: ["asset:read", "asset:write"]`
   - `files: [{ "name": "fileContent", "path": "<CAMINHO_ABSOLUTO_DO_GLB>" }]`
   - `body`:
     ```json
     {"request":{"assetType":"Model","displayName":"NomeDoModelo","description":"Criado no Blender via Forge Studio AI","creationContext":{"creator":{"userId":"<USER_ID>"}}}}
     ```
4. **Polling até concluir (`done == true`)**:
   - Chame `open_cloud_invoke(method="GET", endpoint="/assets/v1/operations/<operationId>", scopes=["asset:read"])` até receber `response.assetId`.
5. **Inserção e Verificação Visual**:
   - Chame `insert_asset(studio_id, assetId="<assetId>", assetName="<Nome>", assetType="Model", parentPath="game.Workspace")`.
   - Ajuste escala, `PivotTo`, `CollisionFidelity`, `SurfaceAppearance` (se precisar) ou `Tool/Handle` via `execute_luau` e valide com `screen_capture`.

### Via 2 (Fallback Instantâneo — Zero Bloqueio de Pasta via `blender_export_roblox_luau`)
Se o `open_cloud_invoke` retornar `"is not inside a directory approved for uploads"` ou `"403/denied"`:
1. **Não pare no erro!** Chame imediatamente `blender_export_roblox_luau(name="...", parent_path="workspace", as_tool=...)` no MCP `blender`.
2. Execute o código Luau retornado via `execute_luau(datamodel_type="Edit")` no MCP `Roblox_Studio` — isso usa **`AssetService:CreateEditableMesh()`** + **`AssetService:CreateMeshPartAsync(Content.fromObject(em))`** para criar a malha 3D exata do Blender direto no Viewport em segundos (com cores e materiais por peça + `WeldConstraint`).
3. Em seguida, informe ao usuário em 2 linhas que o modelo 3D já foi colocado no Viewport e mostre o caminho exato da pasta `.glb` para aprovar em **Studio → Assistant Settings → MCP Permissions → Approved upload directories** caso queira subir as texturas PBR 1K permanentes para a nuvem.

### Se `Roblox_Studio` disser `"tool ... is not enabled"`
- Oriente o usuário a clicar no botão **"ACP: Online"** no topo (ou **"Sincronizar IA (MCPs)"** na aba **Roblox Studio**) para recarregar o servidor `Roblox_Studio` na sessão ativa da IA.
