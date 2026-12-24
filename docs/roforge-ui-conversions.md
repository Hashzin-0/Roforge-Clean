# Motores de conversão Roforge — HUD, mundo, estilos e animações

## Destinos e modos

O destino é **independente do modo espacial**:

- `placement: "hud"` (padrão em novas conversões 2D→3D): Parts são clientes e relativas à câmera; SurfaceGuis interativas são colocadas no PlayerGui, com Adornee para as Parts. Rotações individuais podem ser animadas pelo CFrameValue `RoforgeHudPose`, sem manter cada componente frontal durante sua animação.
- `placement: "world"`: Parts físicas em Workspace com SurfaceGui interativa via PlayerGui.
- `mode: "normal"`: uma única Part/SurfaceGui; `advanced`: camadas 3D independentes; `hybrid`: ScreenGui 2D e somente alguns elementos convertidos em Parts 3D.
- `nodeIds`: seleciona elementos individuais para conversão 2D↔3D; sem `nodeIds`, converte a interface inteira.
- `orientation: "front" | "perspective"` define somente o ângulo inicial; `hudDistance` ajusta o enquadramento de 2 a 60 studs.
- A conversão 3D→2D restaura, quando possível, a posição e o tamanho originais dos elementos, exigindo `flattenParts` quando a geometria manual não tem histórico reversível.

Na Roblox, ViewportFrame renderiza modelos/partes 3D, mas não renderiza GuiObjects de SurfaceGui aninhados. Para painéis interativos com SurfaceGui, use PlayerGui+Adornee: https://create.roblox.com/docs/reference/engine/classes/SurfaceGui e https://create.roblox.com/docs/reference/engine/classes/ViewportFrame.


Três motores determinísticos e stateless aceitam documentos estruturados UiDocumentSchema. Eles não executam Luau, não modificam automaticamente a sessão Roblox Studio e retornam o novo documento em data, com avisos em meta.

| Motor | REST Editor2D | REST Editor3D | MCP capability |
| --- | --- | --- | --- |
| 2D ↔ 3D | POST /api/v2/ui/convert | POST /api/v2.2/ui/convert | ui.convert.2d e ui.convert.3d |
| Estilo X → Y | POST /api/v2/ui/transfer-style | POST /api/v2.2/ui/transfer-style | ui.style.2d e ui.style.3d |
| Animação X → Y | POST /api/v2/ui/transfer-motion | POST /api/v2.2/ui/transfer-motion | ui.motion-transfer.2d e ui.motion-transfer.3d |

## Motor 1: Conversão dimensional

Entrada: document (UiDocument), target (2d ou 3d), placement (hud|world), hudDistance, mode (normal|advanced|hybrid), nodeIds, orientation, depthStep, viewport opcional width/height, spatial3d opcional ao converter para 3d e flattenParts opcional. A dimensão inicial é detectada no documento.

Em 2D→3D, o documento recebe um painel SurfaceGui em Part e os offsets absolutos de UDim2 são transformados usando a razão entre a resolução de referência da tela e os pixels da SurfaceGui. Coordenadas relativas Scale, IDs, hierarquia, estilo, motion, responsive, interactions, tokens e definições de componentes são preservados.

Em 3D→2D, o painel espacial é removido e offsets são reconvertidos. Se o documento contiver Parts secundárias, a conversão é recusada até flattenParts=true ser explicitamente solicitado. Nesse caso, os elementos são transferidos para a ScreenGui, mas posição mundial, faces, profundidade e colisões 3D não podem ser reproduzidas em 2D. Os warnings registram essas perdas; configurações exclusivas da câmera espacial são removidas com aviso.

## Motor 2: Transferência de estilo

Entrada: source, destination, mapping opcional de IDs fonte→destino, strict opcional e includeDecorators opcional.

Aplica apenas aparência visual permitida e compatível com o componente de destino, inclusive UICorner/UIStroke/UIGradient quando autorizados. Mantém posição, tamanho, AnchorPoint, rotação, ordem dos elementos, textos, imagens, IDs de mídia, animações, interações e funções do destino. Associa objetos por ID, depois pelo caminho estrutural, ou pelos mapeamentos explícitos; informa os nós não mapeados.

## Motor 3: Transferência de animações

Entrada: source, destination, mapping opcional, mode replace-mapped (padrão) ou append e strict opcional.

Copia apenas ações motion: nodeId remapeado, trigger, keyframes, easings, tempos, presets e áudio associado; preserva árvore de destino, estilo, geometria, responsive, interactions, tokens e conteúdo. replace-mapped substitui somente animações de nós mapeados, sem alterar animações dos demais componentes. A validação impede animações incompatíveis com o tipo de elemento receptor.

Para aplicar o resultado no Studio, encaminhe explicitamente o documento transformado a studio_build, conferindo previamente seu documentId. A transformação não executa Live Build por si só.

## VS Code: Script Sync e Rojo

A documentação oficial Roblox confirma que Script Sync sincroniza arquivos Luau bidirecionalmente entre diretórios locais e o DataModel do Studio. No Explorer, selecione uma pasta e escolha Script Sync → Sync with Directory, então abra a pasta no VS Code. Criação, renomeação, movimentação e exclusão de scripts na árvore sincronizada também são suportadas. O Studio lembra e pode retomar a sincronização na reabertura do place.

Rojo não é necessário para essa experiência. O Rojo é adequado quando o desenvolvedor quer usar o sistema de arquivos como fonte primária de uma parte maior ou de todo o projeto Roblox (scripts, modelos e hierarquias suportados). Algumas propriedades não sincronizam via Rojo ao vivo; confira as limitações oficiais. Evite sobrepor Rojo ou Script Sync sobre a mesma árvore administrada pelo Roforge Live Build.

Fontes: https://create.roblox.com/docs/scripting/sync ; https://create.roblox.com/docs/projects/rojo ; https://create.roblox.com/docs/projects/file-based-workflows ; https://rojo.space/docs/v7/sync-details/

Limites: motor não converte screenshot arbitrário nem garante paridade pixel a pixel; a LLM pode preparar um documento fonte ou mapear componentes para a transformação determinística. Exporte/valide no Roblox Studio para conferir o resultado final.
