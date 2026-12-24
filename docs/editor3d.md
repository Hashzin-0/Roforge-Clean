# Editor3D — HUD 3D e painéis no mundo

## Destino do painel (seleção explícita no editor)

**HUD 3D** é a opção inicial para novos painéis: o LocalScript instala Parts visuais locais ao cliente, usando a câmera atual como referência de posicionamento e SurfaceGui interativa no PlayerGui apontando ao Part via Adornee. Cada Part armazena CFrameValue "RoforgeHudPose": para cartas orbitais, TweenService deve animar esse valor local, e não alterar permanentemente a câmera. O HUD permanece no enquadramento, mas as partes **não** permanecem automaticamente frontais; a orientação inicial frontal pode evoluir independentemente por animação. O PlayerGui recebe SurfaceGuis nativas, não ViewportFrame.

**Painel no mundo** preserva o fluxo 3D original: Part no Workspace, SurfaceGui nativa com Adornee sob PlayerGui para interação. O painel pode exigir ProximityPrompt, como antes. Documentos preexistentes sem spatialTarget mantêm comportamento world; novos 3D produzidos pelo motor de conversão têm destino hud por padrão.

Os campos serializados são spatialTarget: hud | world e hudDistance: 2..60 (studs). Os modos normal, advanced (múltiplas Parts) e hybrid (2D + 3D) continuam independentes do destino. O painel oferece conversão total e por elemento de 2D para 3D e inversa. Alterar a orientação inicial não desabilita rotações animadas.

**ViewportFrame:** serve para modelos/objetos 3D renderizados em uma ScreenGui, não para renderizar GuiObjects de SurfaceGui aninhadas. Essa limitação é descrita pela Roblox: https://create.roblox.com/docs/reference/engine/classes/ViewportFrame. Para interação de SurfaceGui, recomenda-se parentar ao PlayerGui e configurar Adornee e CanQuery: https://create.roblox.com/docs/reference/engine/classes/SurfaceGui.


## Escopo implementado

A Engine **Editor3D**, no painel Engines de /editor, reutiliza a árvore editável de UI, o Inspector, os sistemas Motion, Responsive e Game UI e o documento versionado UiDocument 1.0. Ativar Editor3D acrescenta a propriedade opcional spatial3d. Documentos 2D anteriores mantêm exportação inalterada.

O painel Editor3D dispõe de catálogo nativo pesquisável e importação de imagens, reaproveitando o mecanismo de inclusão e validação da Editor2D. A cena espacial web usa projeção CSS 3D e permite orbitar arrastando o fundo, aplicar zoom com scroll, escolher qualquer uma das seis faces da Part, definir posição, orientação, dimensão física e PixelsPerStud; o gizmo move a Part no plano X/Y (mouse ou setas). Os campos do painel editam todos os eixos. Clicar na interface projetada seleciona as instâncias e abre suas propriedades no mesmo Inspector. **Os modos Espacial e Superfície 2D agora permitem editar os mesmos elementos:** seleção individual/múltipla, movimentação, alças de redimensionamento, transformação de grupos, snapping, guias inteligentes, ferramentas de desenho vetorial, edição de vértices/curvas e componentes inseridos por arrastar e soltar. O modo Dividida mostra as duas visualizações do mesmo documento, com alterações sincronizadas imediatamente. Há prévia de ações locais dos botões na cena 3D usando a engine Game UI.

A cena web **não** executa física, raycast, iluminação ou renderização real do Roblox Studio; é uma prévia CSS da geometria. A edição direta da SurfaceGui usa **homografia inversa** de quatro pontos do plano projetado para converter ponteiros mouse/touch em coordenadas locais do documento (960×540), mesmo com câmera orbital, zoom, inclinação e perspectiva. Gestos de elementos reutilizam o mesmo motor de edição, snapping e histórico da Editor2D; arrastar o fundo continua orbitando a câmera, enquanto os gizmos manipulam a Part. Formas vetoriais e suas alças usam a mesma conversão. Em ângulos praticamente de perfil, uma superfície degenerada não permite projeção inversa confiável: o gesto é ignorado com segurança, sem alterar o documento. A face/posição reais são exportadas para Roblox.

## Contrato espacial

O campo opcional spatial3d declara partName, face (Front/Back/Left/Right/Top/Bottom), position, rotation, size (studs), pixelsPerStud, anchored, canCollide, transparency, alwaysOnTop e lightInfluence. O Zod valida números finitos, limites de dimensões, nomes e no máximo 4096 pixels por eixo da superfície. Para PixelsPerStud, a resolução virtual depende da face: Front/Back usam Size.X × Size.Y; Left/Right usam Size.Z × Size.Y; Top/Bottom usam Size.X × Size.Z.

**Fonte de verdade:** a árvore original UiDocument.root continua ScreenGui; os nós internos não são convertidos em imagens ou reconstruídos como layout não editável.

## Exportação .rbxmx — UI estática

O pacote único RoforgePackage possui:

- Workspace/PanelPart (Part nativa com Size e CFrame) / SurfaceGui (filhos GuiObjects nativos, face e densidade em pixels corretas);
- StarterGui/<nome do painel> (ScreenGui original completa, sempre editável);
- ReplicatedStorage/RoforgeUI/Modules (Controllers, configurações, RuntimeSupport, SurfaceController);
- StarterPlayerScripts/RoforgeUI.client;
- StudioPlugin/RoforgeStudioSync.plugin (Script **para instalação manual como plugin local**);
- InstallationManifest com instruções/destinos.

Mova o conteúdo das pastas com nomes de serviços para os serviços correspondentes no Explorer do Studio. A ScreenGui original mantém-se visível e editável **no modo Edit do Studio**. Em modo Play, Roblox copia StarterGui para PlayerGui, mas o cliente desabilita apenas essa cópia 2D para evitar sobreposição com a interface espacial. O cliente clona a SurfaceGui nativa da Part para PlayerGui, liga Adornee à Part e desativa a cópia visual de Workspace somente no cliente. Isso evita renderização duplicada e permite ativação de GuiButtons na SurfaceGui conforme a documentação Roblox.

O cliente também reconecta a projeção após a recriação da ScreenGui por respawn (ResetOnSpawn). O módulo SurfaceController observa alterações de propriedades e estrutura na **ScreenGui original do PlayerGui**: propriedades são atualizadas incrementalmente nos nós correspondentes; apenas mudanças estruturais reconstruem a hierarquia projetada e reconectam os controllers. Não altera a ScreenGui nem faz processamento server-authoritative de gameplay. Como a sincronização é unidirecional, alterações feitas na projeção não são reproduzidas automaticamente no original.

### Sincronização durante o modo Edit do Studio

A execução de LocalScripts não está ativa no modo Edit. Para atualizar a SurfaceGui nativa enquanto edita a ScreenGui no Explorer/Properties, salve o Script em StudioPlugin como **Local Plugin** usando o Roblox Studio e habilite o botão **Roforge Editor3D / Sync Surface**. O plugin acompanha Changed, DescendantAdded e DescendantRemoving no StarterGui e clona os GuiObjects para a SurfaceGui. Sem instalar o plugin, a exportação já contém o snapshot nativo correto, mas alterações feitas *após* a importação no Studio não atualizam automaticamente a projeção durante Edit.

A instalação do plugin não é automática, e o código exportado não recebe permissão de plugin no ambiente runtime normal. Revise Scripts antes de instalar. Não execute código externo que não reconheça.

## Exportação .rbxmx — UI por script

**Não há ScreenGui, SurfaceGui nem Part nativas no arquivo de instalação.** O arquivo inclui:

- ReplicatedStorage/RoforgeUI/Modules/PanelFactory (gera SurfaceGui e filhos via Instance.new);
- ServerScriptService/RoforgeSurface.server (gera Workspace/RoforgeWorld/PanelPart por código);
- StarterPlayerScripts/RoforgeUI.client (obtém a Part replicada, usa PanelFactory, define Adornee e insere SurfaceGui no PlayerGui);
- Controllers comuns (Motion, Responsive, Game UI) e manifest.

O script do servidor cria a geometria que precisa ser compartilhada. Cada cliente cria sua própria SurfaceGui interativa com seus componentes. Sem a instalação do ServerScript no ServerScriptService e dos módulos/scripts nos serviços corretos, o pacote importado ainda não executa a interface.

## Limites de validação

Os testes automatizados verificam projeção perspectiva/homografia (incluindo faces espelhadas, pontos externos, geometria degenerada), schema e limites, dimensões das seis faces, a separação entre saídas estática/por script, o XML, controladores e a preservação do modo 2D. Ainda requer verificação manual de importação no Roblox Studio e execução de sincronização, ativação de botões, materiais, geometria, ângulos e iluminação em dispositivos compatíveis.

Fontes oficiais: [SurfaceGui](https://create.roblox.com/docs/reference/engine/classes/SurfaceGui), [containers in-experience](https://create.roblox.com/docs/ui/in-experience-containers), [NormalId](https://create.roblox.com/docs/reference/engine/enums/NormalId), [SurfaceGuiSizingMode](https://create.roblox.com/docs/reference/engine/enums/SurfaceGuiSizingMode), [plugins do Studio](https://create.roblox.com/docs/studio/plugins).

## Composição 3D com múltiplas Parts

A PanelPart principal permanece a raiz da composição. O campo opcional spatialParts contém até 32 Parts com posição e orientação relativas à principal, tamanho, face SurfaceGui, cor e nós visuais próprios. Cada Part adicional cria uma SurfaceGui e uma fonte ScreenGui individual, cujo conteúdo pode ser editado pelo catálogo de componentes. O documento principal ScreenGui permanece editável, mantendo retrocompatibilidade.

Use Nova Part para acrescentar banners e placas em diferentes profundidades. Selecione qualquer Part na árvore espacial, ajuste seus eixos e arraste os indicadores X, Y e Z de redimensionamento. A montagem em Roblox usa WeldConstraint para manter as Parts vinculadas à principal. O modo estático exporta instâncias nativas em Workspace e ScreenGuis em StarterGui, além do Script de vínculo físico; o modo por código cria todas as instâncias com Luau, sem ScreenGui intermediária. O plugin opcional de sincronização do Studio acompanha as fontes das Parts.

## Câmera de gameplay e efeitos

Os modos Enquadramento e Simulação usam uma câmera separada da câmera livre de edição. A configuração gameplayCamera inclui offset de posição, orientação, FieldOfView, duração da transição e efeitos independentes: Cursor Parallax, Cursor Tilt, Idle Sway, Click Impulse e Dynamic FOV, com controles de intensidade, suavização e velocidade.

Ao habilitar a câmera, a exportação inclui ProximityPrompt na Part principal, CameraController e CameraConfig nos Modules do pacote. O jogador abre e fecha a interação acionando o Prompt; Esc também fecha. O cliente utiliza CameraType.Scriptable e restaura CameraType, CameraSubject e FieldOfView anteriores ao encerrar. O jogador também sai da câmera durante respawn. Os efeitos são gerados como Luau funcional, independente do preview web.

## Verificação e limites

O preview usa CSS 3D e aproxima os efeitos de câmera; não simula raycast, física ou iluminação do Roblox Studio. O limite de até 4096 pixels por eixo vale para todas as SurfaceGuis. Testes automatizados verificam esquemas, hierarquias estáticas, builders Luau, câmera, vínculo de Parts e compatibilidade 2D. O pacote ainda exige QA manual de importação, geometria, entrada mobile, ProximityPrompt e materiais no Studio.
