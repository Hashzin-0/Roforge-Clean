# Roforge Engine 3D — /api/v2.2

A Engine 3D partilha o schema UiDocument com a engine 2D, mas exige spatial3d. Utilize POST /api/v2.2/ui/create para criar um painel SurfaceGui espacial padrão, ou envie um documento completo com spatial3d, spatialParts e gameplayCamera.

## Fluxo para ferramentas e LLMs

1. Consulte /api/v2.2/components, /properties, /parts/types, /camera/presets e /schemas.
2. Crie o documento com POST /api/v2.2/ui/create, por exemplo {"name":"Hologram"}.
3. Defina a PanelPart principal com setSpatial3d. Configurações: partName, face, position, rotation, size, pixelsPerStud, anchored, canCollide, transparency, alwaysOnTop e lightInfluence.
4. Adicione Parts secundárias com addPart. Cada part tem id, name, transform, size, face, appearance e nodes[] (UiNodes), além de cor e label. Use replacePart/removePart para edição.
5. Use addNode/setProperty/replaceNode etc. Para manipular filhos de uma Part, informe partId. Para mover elementos entre Parts use sourcePartId, targetPartId e targetParentId.
6. Configure gameplayCamera com setCamera (offset, rotation, FOV, transition, parallax, tilt, idleSway, clickImpulse, dynamicFov).
7. Configure motion e interações exatamente como na Engine 2D e valide via /api/v2.2/ui/validate.
8. Exporte RBXMX com /api/v2.2/ui/export e escolha static ou scripted. Os mesmos dados poderão ser abertos no editor visual.

## Conversão

- POST /api/v2/ui/convert/3d recebe {"document": UiDocument} e adiciona PanelPart e câmera padrão.
- POST /api/v2.2/ui/convert/2d recebe {"document": UiDocument}. Se houver Parts secundárias ou câmera habilitada, exige dropSpatialData=true e sinaliza perda de metadados.
- Não há conversão automática de meshes, física, rigs ou comportamento real do Roblox.

## Limites

A API é stateless; não salva documentos nem executa Luau. Render devolve uma representação estruturada, não render 3D; Test faz validação estática, não teste funcional no Studio. A exportação de interfaces 3D precisa de verificação em Roblox Studio para fidelidade de câmera, iluminação, interação, SurfaceGui, BillboardGui e objetos.

O endpoint GET /api/v2.2/schemas expõe JSON Schemas de documento, criação e operações espaciais, gerados dos validadores Zod.

A Engine 3D também oferece `setVectorShape`, `setVectorPoint`, `removeVectorShape` e `addMotionPreset`, inclusive para elementos em Parts secundárias quando informado `partId`.
