# Motor visual de construção de UI

## Objetivo

Construir interfaces Roblox por manipulação visual, adotando o fluxo de trabalho de um editor de design como o Figma: catálogo de elementos, canvas, camadas, seleção, inspector, histórico e exportação. A semelhança é de interação e organização. A fonte de verdade não é um desenho HTML livre: é um documento estruturado que representa instâncias e propriedades Roblox.

## Fonte única de verdade

O estado do editor é um `UiDocument` validável pelo `UiDocumentSchema` em `src/lib/ui/schema.ts`.

Cada nó contém:
- `id`: identificador estável dentro do documento;
- `className`: classe oficial Roblox;
- `name`: nome da instância;
- `properties`: propriedades com valores primitivos ou valores Roblox tipados;
- `children`: instâncias-filhas.

O mesmo documento é utilizado pela árvore de camadas, canvas, inspector, validação e exportador Luau. Não manter um segundo modelo de UI independente para o preview.

## Organização de código

- `src/lib/ui/editor-document.ts`: criação de documentos/nós e operações imutáveis de árvore.
- `src/lib/ui/schema.ts`: contrato e validação do documento.
- `src/lib/ui/roblox-values.ts`: tipos serializáveis Roblox e validação de valores.
- `src/lib/ui/luau-export.ts`: serialização do documento para código Luau.
- `src/components/editor/visual-editor.tsx`: composição do editor, estado transitório, canvas, árvore, inspector, histórico e interações.
- `src/app/globals.css`: layout e estilos do workspace.

A camada de operações de documento não depende de React. Componentes de interface chamam essas operações e renderizam o resultado.

## Primeiro incremento funcional

1. **Artboard:** canvas de referência 960 × 540, com zoom visual, pan por espaço + arraste ou botão do meio, guias centrais e snapping em grade de 8 px.
2. **Catálogo:** busca entre as classes atualmente registradas. Clique adiciona a instância ao contêiner selecionado; arrastar e soltar insere no ponto do canvas.
3. **Camadas:** árvore recursiva do documento; seleção múltipla por Shift e reordenação de irmãos por arrastar e soltar. A seleção principal permanece sincronizada com o inspector.
4. **Seleção:** clicar/pressionar uma instância no canvas seleciona o nó correspondente.
5. **Transformação:** arrastar move por offsets de `UDim2`; alça no canto inferior direito altera largura e altura. Os valores de escala existentes são preservados.
6. **Inspector:** edita nome, visibilidade, posição, tamanho, cores, transparência, texto e propriedades catalogadas compatíveis com os controles existentes.
7. **Layout e modificadores:** `UIListLayout`, `UICorner`, `UIStroke`, `UIShadow`, `UIGradient` e `UIPadding` possuem pré-visualização aproximada; `CanvasGroup` aplica agrupamento, recorte e transparência; constraints e `UIScale` ficam representados como instâncias reais, com cobertura visual parcial. `UIGridLayout` entra no preview como CSS Grid aproximado. `UIPageLayout` mantém a estrutura e as propriedades no documento, mas o preview não executa navegação de páginas, animações ou input de toque/gamepad.
8. **Histórico:** desfazer/refazer local para operações feitas durante a sessão; atalhos Ctrl/Cmd+Z e Ctrl/Cmd+Shift+Z.
9. **Validação:** o status do documento vem do `UiDocumentSchema`; a exportação fica indisponível quando o schema rejeita o documento.
10. **Exportação:** o fluxo principal baixa um único arquivo RBXMX com a estrutura Roblox. O endpoint Luau legado permanece disponível.

## Convenções de coordenadas

- O artboard usa dimensão de referência 960 × 540 CSS pixels.
- Valores Roblox `UDim2` são preservados como pares `scale` e `offset`.
- Arrastar altera os offsets de `Position`; redimensionar altera os offsets de `Size`. Os componentes de escala não são descartados.
- Os campos do inspector expõem escala e offset separadamente.
- O zoom altera a escala visual do artboard, não os valores persistidos no documento.
- Em elementos gerenciados por `UIListLayout`, o preview posiciona os filhos no fluxo flexível; o preview ainda não reproduz integralmente o algoritmo de layout do Roblox Engine.

## Limites conhecidos

- O catálogo atual é parcial e seus metadados não cobrem todas as propriedades herdadas.
- A renderização web é aproximada. Fontes, rich text, constraints, aspect ratio, automatic sizing, nine-slice, safe areas, input states, gamepad, animações e eventos Roblox não possuem paridade completa.
- Valores de sequência e outros tipos avançados ainda não têm controles visuais dedicados no inspector.
- O editor não executa scripts, eventos ou código Luau.
- O documento e o histórico não são persistidos após recarregar a página.
- Não há colaboração em tempo real nem páginas múltiplas. Seleções de irmãos podem ser movidas e redimensionadas em grupo; guias inteligentes alinham bordas e centros de irmãos diretos no artboard principal. O snapping pode ser desligado e configurado em 4, 8, 16 ou 32 px. Clipboard interno oferece copiar, recortar, colar e duplicar, gerando IDs novos para cada instância clonada.
- O exportador gera código a partir do schema, mas a compatibilidade final precisa ser validada em Roblox Studio.


## Testar UI e edição vetorial independente

- No modo **Testar UI**, todos os motions salvos são inicializados como **Não testado**; `Auto` começa na entrada. Eventos reais `Activated`, `MouseEnter`, `MouseLeave` e `PointerMove` acionam as ações correspondentes ao elemento que recebeu o evento (sem editar o documento).
- O motor de teste calcula os valores a cada frame com o mesmo interpolador da prévia e combina os canais para o mesmo elemento. Cada ação tem estado pendente, executando, OK (após um ciclo sem valores inválidos) ou erro com motivo. O resumo geral só indica **OK** quando todas as animações cadastradas foram verificadas; não indica sucesso para ações pendentes, documento sem motion ou avaliações inválidas.
- Os modos 2D e simulação 3D compartilham a mesma execução e relatórios. O diagnóstico verifica a matemática e a execução web, não constitui teste nativo dentro do Roblox Studio.
- No modo **Editar vértices**, cada ponto ou alça Bézier é editável de forma independente e possui captura de ponteiro com ID próprio. Mover uma âncora conserva as demais âncoras e apenas acompanha suas duas alças locais; mover uma alça não altera a outra. As setas movem o controle selecionado em 1 px; Shift+seta move 10 px. Coordenadas são normalizadas ao retângulo da forma e mantidas em intervalo válido.

## Motor Motion Engine: presets editáveis e runtime nativo

- A biblioteca em `src/lib/ui/motion-presets.ts` define mais de 48 presets reais, agrupados por cursor, iluminação, movimento contínuo, entrada, saída e interação. Ao escolher um preset, o editor cria uma ação validada no documento, não código arbitrário.
- As ações possuem `mode` (keyframes, loop, pointer, orbit ou shine), `preset`, `repeat`, `settings` e os campos legados, preservando documentos anteriores. Propriedades virtuais `Scale`, `Opacity`, `PositionX`, `PositionY`, `StrokeThickness` e `StrokeTransparency` são projetadas para equivalentes Roblox nativos; os números não são inseridos em nomes de propriedades arbitrários.
- `src/lib/ui/motion-engine.ts` fornece interpolação, easing e avaliação matemática da prévia. O RBXMX serializa esses mesmos parâmetros no módulo `MotionConfig`, enquanto `MotionController` executa as fórmulas em Luau em um agendador único com `RunService.RenderStepped`, gerência de eventos e limpeza de conexões.
- Magnetic, Repel, Follow e Parallax convertem movimento do ponteiro em deslocamentos relativos ao centro do objeto; Tilt aplica **rotação 2D** (a GuiObject não oferece transformação 3D perspective nativa); Scale usa `UIScale`, os contornos usam `UIStroke` e Shine utiliza um `UIGradient` sobre uma `Frame` decorativa. Opacity modula as transparências nativas do elemento e descendentes; não executa filtros CSS no Studio.
- Os eventos nativos incluem `Auto`, `Activated` (GuiButton e, em outras GuiObjects, toque/clique por InputBegan), `MouseEnter`, `MouseLeave` e `PointerMove`. A resposta ao ponteiro depende da superfície e do dispositivo. Os modos para botões, teclado/gamepad e input por toque devem ser validados no Studio em layouts `ScreenGui` e `SurfaceGui`.
- Animações de repetição e keyframes não dependem de renderizar `Instance.new` para construir o painel principal. O controlador cria apenas auxiliares de efeito quando necessários. Cada conexão e auxiliar criado é descartado na desmontagem do painel.
- **Paridade:** tempos, funções e configurações são compartilhados por contrato, mas pixels, fontes, gradientes, efeitos de composição, responsividade, diferenças de mouse em superfícies 3D e comportamento do scheduler não podem ser garantidos idênticos em CSS versus Roblox. Faça comparação visual e validação Luau no Studio; a CI verifica schema, fórmulas e fonte gerada, não executa o engine Roblox.

## Imagens importadas

O editor agora verifica assinaturas binárias e permite PNG/JPEG diretamente; WebP, GIF e AVIF suportados pelo decodificador do navegador são rasterizados localmente para PNG estático (primeiro frame para imagens animadas). Mantém limite de 8 MB de entrada e 32 MB no documento. Não executa conteúdo do arquivo. A edição substitui imagens de ImageLabel/ImageButton e a criação insere ImageLabel na hierarquia. Os anexos locais continuam exigindo publicação de asset na importação para o Roblox Studio; um RBXMX não equivale ao envio de imagens pela API de assets.

## Próximos incrementos

1. Expandir e verificar o registry: herança, propriedades herdadas, tipos, defaults, tags, permissões e enum members, sempre com proveniência.
2. Refinar transformações de grupo, guias inteligentes para hierarquias aninhadas e clipboard entre documentos.
3. Completar o renderizador com constraints, fontes, imagens e propriedades de layout Roblox.
4. Adicionar abertura/importação e salvamento local de documentos com versionamento de schema.
5. Planejar persistência remota, autenticação e colaboração apenas depois de definir contratos, autorização e modelo de dados.
6. Validar documentos exportados no Roblox Studio com fixtures de referência.

## Critérios de qualidade

- Canvas, árvore, inspector e exportação sempre refletem o mesmo documento.
- Toda edição mantém IDs e relações pai-filho consistentes.
- Valores inválidos são sinalizados pela validação compartilhada.
- Ações de árvore não removem o nó raiz.
- Operações de documento são testáveis sem renderização React.
- O preview não deve ser apresentado como implementação fiel do engine quando a classe ou propriedade não estiver coberta.
- Respeitar teclado, foco, contraste, dispositivos móveis e `prefers-reduced-motion`.


## Catálogo e propriedades herdadas

O registry diferencia as classes concretas exibidas no catálogo dos grupos de propriedades herdadas. O primeiro conjunto de grupos cobre propriedades editáveis de `GuiObject`, `GuiButton`, texto e imagem. A função `getComponentProperties` compõe os metadados herdados com as propriedades específicas da classe, evitando manter cópias independentes para `Frame`, `TextLabel`, `TextButton`, `ImageLabel`, `ImageButton` e `ScrollingFrame`.

O schema usa a mesma composição para validar propriedades herdadas. O inspetor também consulta essa lista, mantendo catálogo, edição e validação alinhados. A cobertura permanece deliberadamente parcial: propriedades somente leitura, tipos ainda não serializados pelo documento e membros completos de enums não são declarados como suportados.

## Classes de UI adicionadas nesta etapa

O catálogo inclui `CanvasGroup` (herda propriedades de `GuiObject`) e os modificadores `UIShadow`, `UIGradient`, `UIPadding`, `UIAspectRatioConstraint`, `UISizeConstraint`, `UITextSizeConstraint`, `UIScale`, `UIGridLayout` e `UIPageLayout`. As definições de `UIShadow` usam a referência oficial do Creator Hub, incluindo `BlurRadius`, `Mode`, `Offset`, `Spread`, `Inset` e `ShowBehindParent`.

`CanvasGroup` sempre recorta descendentes fora dos próprios limites e consome memória de textura; tamanhos dinâmicos podem exigir recriação dessa textura e qualidade/memória dependem do nível de qualidade do cliente.

A pré-visualização CSS de sombras, gradientes, grid e CanvasGroup é aproximada. A classe e as propriedades são serializadas como instâncias Roblox; o preview web não simula o pipeline de composição, memória de textura, limites de qualidade ou todas as regras do engine.

## Transformação em grupo, alinhamento e clipboard

- Arrastar um membro de uma seleção de irmãos move todos os selecionados, preservando os componentes Scale de `UDim2`.
- O contorno de grupo envolve a seleção de irmãos diretos do `ScreenGui`; o handle no canto inferior direito redimensiona o grupo proporcionalmente a partir dos limites combinados. Para seleções em contêineres aninhados, o handle do nó primário continua disponível.
- Guias inteligentes comparam bordas e centros dos nós selecionados aos irmãos não selecionados no contêiner raiz. A tolerância de alinhamento é de 6 px; por enquanto, o cálculo de guias inteligentes compara irmãos diretos do `ScreenGui` e desenha as linhas no artboard principal.
- O snapping de grade é configurável em 4, 8, 16 ou 32 px, além de poder ser desativado.
- Ctrl/Cmd+C, X, V e D copiam, recortam, colam e duplicam. A clonagem recursiva cria novos IDs em toda a subárvore. O clipboard é transitório e não sobrevive ao recarregamento.
- Seleções de clipboard com nós em pais diferentes são reduzidas ao contexto do nó primário para evitar colar coordenadas de um contêiner em outro.


## Ferramentas vetoriais, edição de nós e estilos Roblox

O cabeçalho `Design / ScreenGui` reúne seleção, edição de vértices, retângulo, elipse, triângulo, trapézio, paralelogramo, quadrado inclinado, pentágono, hexágono, octógono, estrela, seta, chevron, reta vetorial, desenho livre e caneta vetorial. O desenho livre mantém uma prévia em linha aberta durante o gesto, sem preencher ou fechar o traço antes de concluir.

A caneta cria caminhos por cliques sucessivos. Clicar no primeiro vértice fecha a forma; arrastar ao posicionar um vértice cria alças Bézier; Enter finaliza um caminho aberto e Escape cancela. O modo de edição mostra vértices independentes, alças de curva e pontos intermediários para inserir novos vértices nas arestas. Clique com o botão direito em um vértice para removê-lo, respeitando o mínimo de pontos da forma.

A geometria é mantida em `editorData.vectorShape`, incluindo pontos, alças, estado aberto/fechado, preenchimento e contorno. O preview usa SVG. Na exportação, caminhos são rasterizados em PNG transparente e associados a instâncias `ImageLabel`; o Roblox Studio gera o asset ID na importação.

A barra também permite adicionar modificadores Roblox reais ao GuiObject selecionado: `UIGradient`, `UIStroke`, `UICorner` e `UIShadow`. O Inspetor edita os keypoints de `ColorSequence` e `NumberSequence` do gradiente, além das propriedades de contorno, cantos e sombra. Em formas vetoriais, o contorno é parte da geometria e é rasterizado junto ao PNG, pois um Frame/ImageLabel nativo continua retangular.

O diálogo de exportação gera um RBXMX único. Imagens, vetores e sons externos precisam de asset IDs válidos. Consulte [o guia RBXMX](./rbxmx-export.md) para a estrutura, instalação e limitações.

## TextScaled no preview

Quando `TextScaled` está ativo, o preview mede a área efetivamente disponível, calcula um tamanho de fonte que acomoda o conteúdo e observa redimensionamentos do elemento. Se houver um `UITextSizeConstraint` filho, `MinTextSize` e `MaxTextSize` limitam o intervalo. `AutomaticSize` permanece uma propriedade separada: ela redimensiona o objeto pelo conteúdo e não é simulada como TextScaled.

A medição web é uma aproximação do layout tipográfico do Roblox Engine; fontes, RichText complexo e diferenças de métricas entre navegador e engine ainda exigem validação no Studio.


### ScreenGui, modificadores e atalhos de hierarquia

O catálogo ScreenGui inclui propriedades próprias e herdadas de LayerCollector, incluindo DisplayOrder, ClipToDeviceSafeArea, SafeAreaCompatibility, ScreenInsets e ZIndexBehavior. O catálogo de descendentes comuns inclui TextBox, ViewportFrame e VideoFrame. As quatro propriedades individuais de raio do UICorner são exibidas separadamente; elas estão em beta e exigem New UI Capabilities no Studio.

UICorner não é aplicado automaticamente. Em um shape vetorial, seus raios arredondam os vértices da própria geometria; UIShadow é renderizado sobre o contorno do shape e incorporado ao PNG exportado, em vez de afetar o retângulo do ImageLabel. A conversão vetorial arredonda polígonos sem alças Bézier; paths com alças preservam a geometria original.

- Ctrl+D: duplica os objetos selecionados como irmãos, mantendo o mesmo pai na hierarquia.
- Ctrl+C / Ctrl+X: copia ou recorta.
- Ctrl+V: cola os objetos copiados como filhos do objeto selecionado quando ele aceita GuiObjects; se não aceitar, usa o pai do objeto selecionado.


O catálogo também contempla flex layouts recentes: `UIListLayout.HorizontalFlex`, `VerticalFlex`, `ItemLineAlignment` e `Wraps`, além de `UIFlexItem` e `UITableLayout` com suas propriedades específicas.


## Inserção, hierarquia por toque e imagens
- O catálogo insere cada instância no ancestral selecionado mais próximo que aceite a classe, em vez de assumir a raiz do ScreenGui.
- A árvore de camadas permite mover nós por um handle com Pointer Events (mouse, caneta e toque). Soltar no centro de um contêiner cria uma relação pai-filho; soltar nas bordas reordena como irmão. Ciclos e pais incompatíveis são rejeitados pela operação de árvore.
- Arquivos PNG/JPEG podem ser aplicados a ImageLabel/ImageButton ou adicionados como um novo ImageLabel. O conteúdo é armazenado como metadado local do documento para preview e incluído no ZIP de exportação; o Roblox Studio ainda precisa importar o arquivo e gerar o asset ID antes de atribuí-lo à propriedade Image.
- Propriedades numéricas com valor nativo zero permanecem ausentes no documento até serem editadas. O inspetor apresenta o zero como placeholder; limpar um campo remove o override em vez de gravar zero.
- Formas vetoriais novas começam sem contorno (espessura zero). O preenchimento permanece editável; contornos devem ser adicionados explicitamente via UIStroke.


## Inspetor de propriedades — edição nativa
- Position e Size usam um campo compacto de dois valores Scale, separados por vírgula (X,Y), com expansão para dois cartões independentes (X e Y) contendo Scale e Offset. Se o usuário informar apenas um número (por exemplo, `0.5`), ele é aplicado igualmente a X e Y; ao informar dois (`0.5,0.1`), cada eixo mantém seu próprio valor. Valores editados no inspetor são normalizados para até seis casas decimais para evitar resíduos de precisão de ponto flutuante.
- Componentes numéricos iguais a zero aparecem como campos vazios com placeholder zero; o valor numérico continua sendo preservado no UDim2 serializado quando necessário para representar a geometria.
- Propriedades Enum usam seletores fechados com os membros publicados pelo Roblox Creator Hub. O registry mantém as opções associadas ao tipo Enum, incluindo LineJoinMode (Round, Bevel, Miter), ApplyStrokeMode, BorderStrokePosition e StrokeSizingMode.
- A lista de opções é derivada das referências oficiais de enums do Creator Hub; tipos ainda não catalogados são identificados como tal e nunca recebem um campo de texto livre para inventar membros.


## Fase 2 — composição profissional

- Alinhamento e distribuição: selecione dois ou mais elementos irmãos via Shift e use o painel Composição do inspetor. Alinhamento de arestas/centros, distribuição uniforme e espaçamento X/Y explícito são operações sobre propriedades Roblox UDim2, preservando offsets. Não move elementos entre pais.
- Biblioteca reutilizável: transforme um GuiObject em componente do documento, salve variantes (instantâneos com hierarquia real), insira novas instâncias e alterne variantes mantendo o ID da instância e IDs de descendentes compatíveis. Atualizar uma variante a partir da instância propaga seu conteúdo às demais instâncias dessa variante sem sobrescrever sua posição. Desvincular remove apenas a associação.
- Design Tokens: crie tokens tipados e vincule-os às propriedades compatíveis dos nós. Edições de tokens de cor e número propagam para instâncias e modelos de componentes, materializando valores concretos no RBXMX e Luau. A edição manual de uma propriedade vinculada remove o vínculo. Excluir token conserva os valores aplicados.
- Typography Studio: Font, TextSize, LineHeight, TextScaled, TextWrapped, RichText e alinhamento por enums Roblox; a pré-visualização web usa fontes substitutas e não garante equivalência exata com a renderização no Studio.
- Texture Studio: para imagens, controle nativo ScaleType=Tile, TileSize, colorização e transparência; para contêineres, adicione um ImageLabel de sobreposição (o campo Image usa asset Roblox). A visualização de rbxassetid:// depende do Studio e pode aparecer como placeholder no navegador.
- Persistência: tokens e definições de componentes vivem no mesmo UiDocument (schemaVersion=1.0, propriedades opcionais tokens e componentDefinitions); as instâncias mantêm editorData.componentRef e editorData.tokenBindings, validados por Zod. A hierarquia exportada continua formada exclusivamente por instâncias Roblox e mantém compatibilidade com os modos RBXMX estático e scriptado. Biblioteca e tokens são metadados do editor, não serviços adicionais do Roblox.


### Portabilidade e composição aninhada

A biblioteca de componentes e tokens pode ser exportada e importada em formato `RoforgeComponentLibrary.json`. A importação valida o conteúdo por schema Zod, remapeia IDs conflitantes de tokens/componentes e não executa nenhum script recebido. Os componentes importados ficam disponíveis para instanciar em outros documentos.

As guias inteligentes e a moldura de seleção múltipla respeitam a origem acumulada de contêineres aninhados; operações de alinhamento continuam restritas a elementos irmãos.


## Fase 3 — Motion Timeline e Responsive Studio

- Motion agora aceita sequências de 2 a 16 keyframes em tempos normalizados de 0 a 1, com duração, atraso, easing e direção explicitamente validados. Ações antigas sem keyframes permanecem válidas. O modo de prévia altera apenas a renderização do navegador: a hierarquia e as propriedades salvas não são alteradas. O controle Roblox exportado executa os keyframes com TweenService, cancela animações substituídas, valida o estado Completed e desliga conexões na destruição.
- Reduced motion: o runtime respeita GuiService.ReducedMotionEnabled e aplica o valor final sem deslocamentos intermediários. O navegador também deve respeitar a preferência de movimento reduzido.
- Responsive Studio permite selecionar presets de visualização Desktop, telefone em retrato, tablet em retrato e ultrawide; a resolução do canvas muda sem reescrever o documento. Regras por faixa de largura (0–8192) e orientação aplicam apenas propriedades Roblox permitidas (Position, Size, AnchorPoint e Visible). Regras são validadas no mesmo UiDocumentSchema usado pela API. As regras funcionam por último override correspondente em ordem de declaração; regras inexistentes restauram o valor estático original no runtime.
- O pacote RBXMX inclui ResponsiveController, ResponsiveConfig, MotionController e MotionConfig dentro de ReplicatedStorage/RoforgeUI/Modules. O LocalScript vincula os controladores depois da clonagem da ScreenGui e os libera quando ela é destruída. Estilo, motion e breakpoints não executam código enviado pelo usuário.
- Os presets são simulações de dimensões de viewport: UIInset, barra superior, PreferredInput, fontes e os cálculos internos de layout do Roblox Studio não são reproduzidos exatamente no navegador. Valide no Device Emulator e no Controller Emulator antes de publicar.

## Fase 4 — Game UI Studio (interfaces de jogos)
A quarta Engine, Game UI, permite adicionar seis modelos de interfaces de jogo como hierarquias editáveis de instâncias Roblox: Stats Dashboard, Rewards, Inventory, Ability Dashboard, Progression e HUD Builder. As receitas criam Frame, TextLabel, TextButton e UICorner com propriedades nativas, IDs únicos e conteúdo ilustrativo. Os novos nós são inseridos dentro do contêiner escolhido, sem substituir a árvore existente. Tudo permanece editável pelo Inspector e exportável pelo mesmo UiDocument.

O botão Testar UI, disponível no cabeçalho e no Game UI Studio, suspende as ferramentas de transformação durante o teste e aciona botões com clique, toque ou Enter/Espaço. As mudanças de texto e visibilidade só afetam o overlay do navegador; reiniciar/sair restaura a prévia e não altera o documento.

O campo opcional interactions do UiDocument versão 1.0 possui nodeId (GuiButton), targetId (GuiObject), kind (show, hide, toggleVisible ou setText) e texto com limite de 120 caracteres apenas para setText. A validação recusa origens/targets inválidos, ações não reconhecidas e propriedades extras; exclusões eliminam ações órfãs; cópia e duplicação remapeiam IDs quando origem e destino foram clonados.

O pacote .rbxmx inclui GameUIController e GameUIConfig como ModuleScripts reais, carregados pelo LocalScript em ambos os modos de exportação. O controlador usa GuiButton.Activated e desconecta eventos no encerramento. Ele não concede moeda, XP, recompensas, inventário, habilidades de combate ou realiza compras: essas operações permanecem domínio autoritativo do servidor e precisam de integração própria.

### Expansão da Fase 4 — Rebirth, Notification System e Loading Screen

Game UI Studio passa de seis para nove modelos, mantendo a mesma árvore UiDocument, o Inspector e a exportação .rbxmx existente. Os três novos modelos usam exclusivamente instâncias Roblox nativas e ações locais permitidas por UiInteractionActionSchema.

- Rebirth Panel: exibe atributos e requisitos de exemplo para um renascimento, mostra um diálogo de confirmação em duas etapas, aceita cancelamento e registra o resultado da demonstração apenas em um TextLabel. Ações não executam renascimento nem alteram progressão persistente; a transação e a autorização pertencem ao servidor do jogo.
- Notification System: interface com exemplos de sucesso, aviso e erro, três botões demonstrativos para alternar o aviso exibido e botões individuais de fechar. Este modelo não implementa ainda uma fila, limite de simultaneidade, duração automática nem integração com eventos externos; essas funcionalidades podem ser adicionadas mediante uma interface de runtime específica.
- Loading Screen: interface de tela cheia com título, indicador de progresso ilustrativo (42%), etapas visuais e fluxo de prévia de conclusão/entrada. O botão Simular conclusão expõe Entrar e muda o texto; Entrar oculta a interface somente no cliente. O indicador não representa downloads, carregamento de instâncias ou progresso real.

Limitações de execução: a tela de carregamento exportada segue a instalação atual do pacote RoforgeUI em StarterPlayerScripts. Isso não equivale a uma tela inicial de bootstrap em ReplicatedFirst. Para um carregamento inicial real, a instalação do jogo precisa colocar um LocalScript e sua UI sob ReplicatedFirst, remover a tela padrão com ReplicatedFirst:RemoveDefaultLoadingScreen() na inicialização apropriada e conectar o progresso real de assets a ContentProvider:PreloadAsync() de maneira controlada, com falhas tratadas, sem bloquear indefinidamente o jogador. Não se deve usar o percentual de exemplo como métrica de PreloadAsync.

Todos os textos e cores podem ser editados no Inspector; as ações podem ser revisadas na Engine Game UI. Nenhum endpoint de gameplay foi acrescentado.

Referências oficiais (consultadas em 9/12/2026):
- https://create.roblox.com/docs/reference/engine/classes/GuiButton
- https://create.roblox.com/docs/players/loading-screens
- https://create.roblox.com/docs/reference/engine/classes/ContentProvider
- https://create.roblox.com/docs/performance-optimization/improve

## Editor3D (SurfaceGui)

Uma nova tab Editor3D usa a mesma árvore ScreenGui e Inspector da Editor2D e adiciona parâmetros físicos da PanelPart. A viewport CSS 3D permite órbita, zoom, face, transformações da Part, seleção e edição direta dos elementos (arrastar, redimensionar, grupos, snapping, guias inteligentes, vetores e vértices), além do teste de interação local. A projeção inversa transforma movimentos mouse/touch de perspectiva em coordenadas planas do mesmo documento e preserva desfazer/refazer. O modo Superfície 2D permanece disponível como alternativa de criação, arrasto e redimensionamento; Dividida exibe a projeção e o canvas original. O RBXMX oferece fluxos estático e script completamente distintos. Consulte `docs/editor3d.md`; a prévia não é um emulador da renderização Roblox; a edição espacial utiliza projeção CSS 3D e homografia inversa, sem executar física ou raycast do Studio.


## Estilos gráficos universais — compilador nativo primeiro (dezembro de 2026)

O Editor2D agora permite configurar contornos **sólidos, tracejados e pontilhados** em GuiObjects pelo inspetor gráfico, sem criar manualmente filhos Roblox. As escolhas são armazenadas em `editorData.graphicStroke` (cor, espessura, comprimento e intervalo), não em propriedades inexistentes da engine. O documento permanece compatível com schema 1.0.

- **Sólido:** o compilador cria um `UIStroke` nativo em RBXMX e Luau, somente se não existir um contorno nativo explícito no elemento.
- **Tracejado/pontilhado retangular:** o exportador instala `GraphicStrokeController` compartilhado; o Luau compõe segmentos de `Frame` e refaz a geometria quando `AbsoluteSize` mudar. O botão/texto original continua interativo, sem textura ou asset ID adicional.
- **Formas vetoriais:** `strokeStyle`, `dashLength` e `dashGap` pertencem à geometria editável, com prévia SVG e conversão do padrão para o PNG do próprio vetor já exigido pelo fluxo de exportação.
- **Efeitos nativos:** `UIShadow` e `UIBlur` podem ser adicionados diretamente pelo inspetor, com propriedades verificadas na documentação. `UIBlur` é **beta no Roblox Studio (dezembro/2026)** e não deve ser considerado disponível universalmente nos clientes publicados; prévia CSS e Studio podem diferir.
- **Limites:** bordas tracejadas/pontilhadas do controlador Luau usam quatro arestas retilíneas; cantos `UICorner` arredondados não possuem aderência curva perfeita. Não afirmar fidelidade de pixel nesses casos. UI com clipping e contornos externos exige testes no Studio.

A API v2 aceita `setGraphicStroke` e `removeGraphicStroke` com `nodeId`; não adicione pseudo-propriedades a `node.properties`. A geração é determinística e não executa scripts enviados pelo usuário.

Referências: [UIStroke](https://create.roblox.com/docs/reference/engine/classes/UIStroke), [UIShadow](https://create.roblox.com/docs/reference/engine/classes/UIShadow), [UIBlur](https://create.roblox.com/docs/reference/engine/classes/UIBlur) e [enum UIBlurStrength](https://create.roblox.com/docs/reference/engine/enums/UIBlurStrength).


## Composição gráfica e vetores compostos

O Editor2D mantém `editorData.graphicAppearance` com múltiplos preenchimentos, filtros, máscara e mesclagem, todos validados e editáveis. O preview CSS/Canvas é aproximado. Para uma única cor ou um único gradiente linear, o compilador prioriza `BackgroundColor3`/`UIGradient`; para efeitos não nativos, gera PNG **somente da camada de efeito** e inclui um filho `ImageLabel` separado no pacote do Roblox. O conteúdo/texto do botão continua nativo e interativo. Esses PNGs exigem importação/publicação no Studio e vínculo segundo o manifesto; nenhum ID é inventado.

As ferramentas vetoriais trabalham com curvas Bézier, traçados e contornos compostos que respeitam `fill-rule=evenodd`. A operação booleana usa uma grade limitada para gerar contornos editáveis e preserva as duas formas originais, ocultas. Não é uma implementação exata para manufatura/CAD; verifique a aparência no Studio.


### Máscaras vetoriais, alfa e texturas proporcionais (continuação da Engine 2D)

- `graphicAppearance.maskPath` guarda pontos normalizados (0 a 1), alças Bézier opcionais e até 32 contornos internos. O inspetor permite arrastar âncoras, usar teclado (setas e Shift) e ajustar coordenadas numericamente. Gestos de arrasto consolidam a edição em uma alteração do histórico.
- `mask: "shape"` com `maskPath` aplica preenchimento `evenodd` e recorta **somente a camada gráfica**. Prévia utiliza imagem de máscara SVG responsiva e exportação utiliza Canvas 2D/Path2D. Os contornos de recorte não afetam cliques, hitboxes ou filhos nativos.
- `mask: "alpha"` usa o canal alfa de um arquivo PNG já importado no mesmo elemento (`editorData.uploadedImage`). Não utiliza uma imagem JPEG nem inventa dados alfa. A máscara é aplicada ao PNG do efeito via `destination-in`, não ao GuiObject inteiro.
- Texturas de efeitos são renderizadas nas proporções calculadas para o objeto, com maior dimensão limitada a 1024 pixels e preservação da transparência nativa; assinaturas de deduplicação incluem tamanho/opacidade. A geração do pacote inclui elementos do documento principal e dos SurfaceGuis secundários.
- A exportação RBXMX/Luau mantém o GuiObject original e cria `__RoforgeAppearanceImage` somente quando necessário. **Ainda é obrigatório importar o PNG e atribuir o asset ID no Studio** conforme `assets-manifest.json`; nenhum asset ID fictício é gerado. O rasterizador opera no navegador, enquanto a API/MCP reutiliza o schema/operations existente sem uma nova rota.
- **Limite explícito:** não há recorte vetorial arbitrário de todos os descendentes nativos nem mesclagem de pixels com o restante da cena; para isso seria necessário rasterizar o grupo inteiro ou usar composição diferente com perda de interatividade. A renderização final deve ser conferida no Studio.

## Estúdio unificado

O estúdio em `/engines?tab=interfaces` usa o mesmo documento nas visualizações 2D, 3D e dividida. Trocar a visualização preserva os elementos e o histórico. As opções de Part e câmera ficam disponíveis na visualização espacial.

A exportação permite escolher ScreenGui para 2D ou Part com SurfaceGui e configuração de câmera para 3D. A escolha gera uma cópia do documento. Parts secundárias ficam fora da exportação 2D. O formato FBX utiliza a estrutura espacial.

A página `/preview/editor` abre o editor com um exemplo editável. A prévia estática em `preview/studio` pode ser gerada com `node preview/studio/build.mjs` para demonstração independente.

### Estúdio Graphy

O editor unificado usa o mesmo canvas e as mesmas ferramentas na aplicação e na prévia estática. A prévia mantém os projetos na sessão do navegador e não conecta nuvem ou MCP. Em Camadas, o botão + oferece classes compatíveis com o contêiner selecionado. Graphy reúne ferramentas vetoriais e propriedades de geometria e aparência; o modo Roblox mostra os campos tipados disponíveis no registro de cada classe. O registro ainda é parcial. Frames opacos sem aparência gráfica personalizada podem ser convertidos em vetores editáveis, preservando filhos e identidade. A edição de vértices e curvas permite deformar o contorno. O modo dividido usa uma divisória horizontal. Na cena 3D, os controles Girar e Tamanho permitem arrastar ou informar valores por eixo.

Os campos Frame.Style e GuiObject.InputSink seguem as referências oficiais de [Frame](https://create.roblox.com/docs/reference/engine/classes/Frame), [GuiObject](https://create.roblox.com/docs/reference/engine/classes/GuiObject), [FrameStyle](https://create.roblox.com/docs/reference/engine/enums/FrameStyle) e [InputSink](https://create.roblox.com/docs/reference/engine/enums/InputSink). Referências a outras instâncias e propriedades somente leitura não são entradas editáveis do documento.

### Materiais de texto Graphy

Selecione um TextLabel, TextButton ou TextBox e abra Graphy. A biblioteca oferece 46 materiais, 258 variantes anteriores intactas e 276 novas (534 variantes, 580 opções no total), incluindo metais, fogo, água, terra, fumaça, efeitos estelares, vegetação, bolhas de sabão e cera de vela. Selecione um efeito para ver suas variantes anteriores (~1 a ~6) e novas (~7 a ~12); a busca encontra também os nomes delas. Lama, espaço e espaço-tempo possuem seis variantes novas, sem variantes anteriores. O configurador ajusta forma, tipografia, cor, degradê, direção, vento, distorção e parâmetros próprios do material. O modo 3D permite orbitar a geometria extrudada e ajustar luz, profundidade e chanfro; o resultado é renderizado em PNG transparente. Não é uma simulação volumétrica de fluidos. Consulte [os estudos e referências](graphy-research.md). O material acompanha a edição do texto e pode ser substituído ou removido.

A forma também é procedural: o fogo cresce das bordas do glifo; a água ondula e pinga; a fumaça usa um campo de densidade advectado; terra e pedra têm bordas irregulares; cristais e eletricidade alteram a silhueta. Ramos, trepadeiras, flores, arbustos, musgo e raízes são desenhados a partir do esqueleto das letras, sem pintar uma fonte verde por baixo. Bolhas de sabão podem formar um conjunto de esferas ou uma única película inflada por letra, com interferência e reflexos. Água oferece superfície líquida, letras formadas por gotas, respingos e ondas; cera usa uma união suavizada de volumes, luz quente e escorrimentos irregulares. O fogo deforma os próprios traços superiores das letras, além da advecção de calor. O fogo ilustrado usa crestas esculpidas e filetes vermelhos e amarelos; o fogo luminoso usa calor advectado. As miniaturas, a tela e o PNG compartilham o renderizador. A prévia animada de materiais fluidos respeita movimento reduzido e pausa fora da tela; o PNG é um quadro estático com fundo transparente.

O Roblox recebe UIGradient e UIStroke editáveis. Texturas, brilho e profundidade da prévia usam recursos do navegador e não são reproduzidos integralmente pelos componentes nativos. Para usar a aparência rasterizada, baixe a textura PNG do texto e importe-a como imagem no Studio. A fonte rasterizada usa a alternativa disponível no navegador. Se já houver um gradiente ou contorno de texto ativo, desative-o antes de aplicar o material.

### Halftone

O seletor do estúdio alterna entre Interfaces e Halftone na mesma página. Os painéis flutuantes e as ferramentas mudam com o modo, preservando o trabalho de cada um. O endereço `/engines?tab=halftone` abre o estúdio nesse modo. O motor gera padrões a partir de gradientes radiais, lineares e em losango, texto ou imagens locais. Há formas geométricas e símbolos, grades alternadas ou hexagonais, controles de centro, direção, espaçamento, contraste, limiar, cor e transparência. O resultado pode ser baixado em PNG, WebP, JPEG, SVG ou PDF (imagem rasterizada com fundo) e enviado ao editor como ImageLabel. A configuração pode ser salva em JSON. Imagens importadas permanecem no navegador e precisam ser selecionadas novamente ao abrir uma configuração JSON.

Os encaixes do cabeçalho e da barra de desenho são independentes. A transição de modo e o brilho são recortados aos cartões do ScreenGui e das superfícies 3D. A preferência de movimento reduzido desativa a animação.

### Texture

O modo Texture compartilha o estúdio com Interfaces e Halftone. Gera materiais procedurais de madeira, tinta, terra, grama, papel de parede, relevo, água, papel, tijolo, ladrilhos e pedra, ou importa imagens locais PNG, JPEG e WebP. A prévia permite repetir a textura e examinar os mapas de cor, altura, normal e rugosidade. Cada mapa pode ser exportado em PNG ou enviado como ImageLabel ao documento aberto. A opção de espelhamento produz uma repetição simétrica para imagens importadas. Os mapas procedurais são gerados com uma semente determinística. Configurações JSON não incluem a imagem de origem.

## Contornos e responsividade no inspector

Ativar Contorno em um elemento cria um estilo gráfico proporcional ao menor lado
do elemento na referência do editor. O usuário pode escolher pixels fixos e editar
cor ou gradiente linear, com ângulo e opacidade. O exportador RBXMX/Luau cria
UIStroke em modo Border e um UIGradient filho para o gradiente. Documentos antigos
sem modo de dimensionamento mantêm a espessura fixa. UIStroke manual tem prioridade.
Tracejados e pontilhados usam geometria procedural no pacote RBXMX e acompanham
o tamanho do elemento. O plugin Studio aplica o contorno sólido e seu gradiente
em Live Build; padrões procedurais dependem do runtime do pacote exportado.

A responsividade é automática por padrão para cada componente. O controle
Automática no inspector permite fixar apenas o componente selecionado em pixels,
preservando sua posição e tamanho na referência. Os filhos mantêm seus próprios
controles. As regras de breakpoint do componente fixo ficam suspensas e são
preservadas para reativação. Textos automáticos usam TextScaled e TextWrapped.
A conversão é local ao elemento e não substitui testes de layout em diferentes
resoluções. A disponibilidade de propriedades recentes de UIStroke depende da
versão do Studio. O preview web é aproximado.

### Operações vetoriais e biblioteca de efeitos

Selecione duas formas vetoriais do mesmo contêiner para unir, intersectar,
subtrair ou excluir a área de sobreposição. O resultado mantém as fontes
ocultas. Selecione a forma composta e use **Desunir** para restaurá-las.
A exclusão de um componente continua disponível no painel de camadas.

Em Efeitos gráficos, a biblioteca reúne 106 presets pesquisáveis por nome
e categoria, com amostras e carregamento progressivo. Inclui holografia,
glitch, metais, luz, vidro, energia, padrões, texturas, degradês e composições
cinematográficas.
Os filtros e as cores permanecem editáveis. A exportação rasteriza os efeitos
que não possuem equivalente nativo, preservando os controles e textos Roblox.
O glitch é estático e determinístico para uma mesma semente. A prévia usa
deslocamento SVG aproximado e a textura exportada usa separação de canais.
