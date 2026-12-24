# Interfaces 3D e interações espaciais Roblox

Escolha SurfaceGui para interfaces fixadas a uma superfície, BillboardGui para elementos orientados à câmera e ViewportFrame para exibir modelos 3D dentro de uma interface.

- Defina Face, Adornee, CanvasSize ou PixelsPerStud conforme o modo de dimensionamento. Verifique orientação, distância, oclusão e legibilidade.
- Para botões interativos em SurfaceGui ou BillboardGui, considere a hierarquia PlayerGui e Adornee apontando para o objeto no mundo; teste a entrada real no cliente.
- Use CameraType.Scriptable para sequências controladas no cliente. Preserve e restaure câmera, sujeito e controles ao sair, morrer ou interromper a interação.
- Use WorldModel e câmera dedicada quando necessário em ViewportFrame; não presuma que a física e iluminação sejam equivalentes às do Workspace.
- Separe animações locais de ações autoritativas. Valide distância, permissões e contexto no servidor para interações de gameplay.
- Trate toque, mouse, gamepad, respawn, streaming e fechamento inesperado. Evite criar câmeras ou conexões a cada frame.
- Teste rigs e modelos reais, diferentes distâncias e proporções de tela.

Referências: https://create.roblox.com/docs/reference/engine/classes/SurfaceGui e https://create.roblox.com/docs/reference/engine/classes/BillboardGui e https://create.roblox.com/docs/reference/engine/classes/ViewportFrame
