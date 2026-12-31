# Arquitetura inicial do Roforge

## Classificação

Aplicação web full-stack com editor visual de documentos UI, catálogo de classes Roblox, API pública e biblioteca versionada de Skills. A implementação usa Next.js App Router, React, TypeScript e Zod. O editor visual possui fluxo funcional no cliente, mas ainda não tem persistência de projetos nem sincronização entre dispositivos.

## MCP serverless

- `src/app/api/mcp` recebe Streamable HTTP stateless em Node.js (Vercel Serverless Functions), sem SSE persistente ou sessões em memória.
- `src/lib/server/mcp-server.ts` expõe Tools, Resources e Prompts com descoberta progressiva e reutiliza os serviços de edição, validação e exportação de UI V2/V2.2 e os índices V3/V3.5.
- Identidade por Bearer opcional, checagem de Origin, validação de JSON-RPC e limites de complexidade/bytes; a proteção por IP em memória não substitui WAF/rate limiting distribuído.
- Documentação: `docs/mcp-serverless.md`. A existência da rota no código não equivale a deploy ativo.

## Limites de domínio

- registry: metadados de classes e propriedades Roblox.
- ui: schema versionado de documentos, valores Roblox serializáveis, validação, operações imutáveis de árvore e exportadores.
- components/editor: apresentação do editor, canvas, árvore de camadas, inspector e interações de ponteiro.
- server: controles de tráfego e utilitários exclusivos do servidor.
- api-route-handlers/v1: usuários e comunidade.\n- app/api/v0.5: documentação e contratos.\n- app/api/v2: Editor2D; app/api/v2.2: Editor3D; app/api/v2.5: EditorJogo (desenvolvimento); app/api/v2.7: Geração3D (em breve).\n- app/api/v3: catálogo de capacidades, diretrizes e Vaults.\n- app/api/v3.5: catálogo de assets Roblox.
- app: rotas e composição da interface.
- skills: pacotes de instruções especializadas versionadas. Skills são conteúdo documental; scripts são validadores/evaluators determinísticos, nunca executores de código de usuário.

## Arquitetura de API por domínio

A numeração dos namespaces define responsabilidade funcional, não apenas sequência temporal de versões. O núcleo de UI (`src/lib/ui/schema.ts`, operações de árvore e exportadores) é compartilhado pelo editor web e pelas APIs dos motores. HTTP, limites e triagem ficam nos serviços `src/lib/server`.

- `/api/v1`: Core, health e config.
- `/api/v0.5`: documentação, OpenAPI, exemplos e guias LLM.
- `/api/v2`: Engine 2D com CRUD de nós, propriedades, motion, responsividade e interações.
- `/api/v2.2`: Editor3D, Parts secundárias, SurfaceGui, câmera e operações espaciais.
- `/api/v2.5`: EditorJogo: interface de parâmetros diretamente no Roblox (em desenvolvimento).
- `/api/v2.7`: Geração3D: modelos tridimensionais (em breve).
- `/api/v3`: catálogo de Skills, Agents, MCPs, diretrizes, capacidades e Vaults.
- `/api/v3.5`: catálogo de assets com proveniência, licença e URLs seguras.

A API é stateless (o cliente fornece o documento a cada alteração). Lotes são validados atomically, inclusive referências entre elementos. Os motores não geram imagens de prévia nem testam o Roblox runtime remotamente: render e test indicam claramente suas limitações.

## Documento de UI

O documento é uma árvore de instâncias serializável. Cada nó tem identificador, classe, nome, propriedades, filhos e metadados de edição opcionais para geometria vetorial, sem introduzir propriedades fictícias no Roblox. O schema 1.0 aceita valores primitivos e valores Roblox marcados por tipo: UDim, UDim2, Vector2, Color3, EnumItem, NumberSequence e ColorSequence. A validação compara tipos conhecidos com metadados do catálogo, que permanece parcial.

## Motor visual — estado atual

- Canvas representa o documento como árvore de instâncias.
- Seleção compartilhada entre canvas, camadas e inspector.
- Ferramentas vetoriais com presets geométricos, paths abertos/fechados, curvas Bézier e edição de vértices.
- Adição, remoção, renomeação e alteração de propriedades operam sobre o mesmo documento.
- Movimentação e redimensionamento por ponteiro.
- Histórico local de desfazer/refazer.
- Exportação JSON e Luau.
- Pan, zoom, snapping configurável, guias inteligentes, seleção múltipla, transformação de grupos e clipboard transitório com regeneração de IDs.
- Preview web aproximado, sem paridade pixel a pixel com o engine.

## Contrato de aparência Roblox e fidelidade do preview

- `src/lib/ui/roblox-enums.ts` é a fonte única das opções de EnumItem expostas pelo inspector e dos tokens numéricos serializados para RBXMX. A validação rejeita membros desconhecidos para enums registrados. Não equivale ao dump completo de classes/enums da engine; o catálogo de propriedades é deliberadamente parcial.
- `src/lib/ui/roblox-appearance.ts` define geometria testável de UICorner e UIStroke. UICorner usa a menor dimensão e limita o raio à metade; o atalho `CornerRadius` é expandido nos quatro raios nativos da exportação e não é serializado sozinho.
- O contorno UIStroke é pré-visualizado por caminho SVG separado do retângulo, usando `BorderStrokePosition` (Outer/Center/Inner), `BorderOffset`, `StrokeSizingMode`, `Thickness`, `LineJoinMode`, `Enabled`, `ApplyStrokeMode`, `Transparency`, `Color`, ZIndex entre contornos e UIGradient filho. UICorner determina a curva e, conforme o comportamento documentado, o stroke acompanha os cantos arredondados mesmo com Miter/Bevel selecionado.
- `GuiObject.BorderSizePixel` e `BorderMode` são separados do UIStroke, como propriedades distintas no Studio. LayoutOrder/SortOrder, Wraps, posicionamento, tamanho, dimensões de constraints, alinhamento de texto e reamostragem Pixelated recebem aproximações adicionais.
- O inspector exibe a descrição da propriedade e identifica explicitamente as propriedades que serão exportadas mas **não terão efeito no preview web**, por meio de `src/lib/ui/property-preview-coverage.ts`. Um campo com efeito no navegador não significa paridade exata com o Roblox.
- A geometria SVG e o CSS são aproximações do navegador: clipping em contêineres com rolagem, texto, UIGradient, flex/grid e transformações avançadas podem divergir do rasterizador Roblox. A validação definitiva dos arquivos `.rbxmx` e do Luau deve ocorrer no Roblox Studio.

**Referências primárias:** [UICorner](https://create.roblox.com/docs/reference/engine/classes/UICorner), [UIStroke](https://create.roblox.com/docs/reference/engine/classes/UIStroke), [Appearance Modifiers](https://create.roblox.com/docs/ui/appearance-modifiers).

## Fidelidade nativa e limites de renderização

O Roforge mantém dois caminhos complementares para o mesmo documento de instâncias:

- **Roblox Studio:** exportação RBXMX de instâncias Roblox reais, com seus tipos e enums. Em modo estático, o pacote inclui `StudioPlugin/RoforgeParityAudit.plugin` (plugin local opcional) e `ReplicatedStorage/RoforgeUI/Modules/StudioParityConfig`, permitindo conferir *no Roblox Studio* a hierarquia, parentalidade e os valores das propriedades importadas sem execução automática de código do usuário. O auditor é somente leitura e não envia informações pela rede. Ele **não mede pixels** nem substitui um teste visual.
- **Prévia web:** simulação no navegador de propriedades suportadas, como dimensões e restrições, UIStroke/UICorner, spritesheets, ImageColor3, SliceCenter/SliceScale, TextWrapped, MaxVisibleGraphemes, um subconjunto de RichText, tipos e distribuição de UIGradient, CanvasSize/CanvasPosition e eixos de ScrollingFrame, StartCorner/CellSize/CellPadding de UIGridLayout, flex de UIListLayout, navegação simples de UIPageLayout.
- **Limite técnico documentado:** o renderizador de GUI do Roblox Studio não está disponível como biblioteca de browser. CSS/SVG, fontes, processamento de imagens e layout não são o mesmo motor. Uma promessa de *paridade pixel a pixel completa* sem comparação com o Roblox Studio é tecnicamente insustentável. UIGradient nos textos/imagens, font rasterization, clipping complexo, layouts avançados, ViewportFrame e VideoFrame exigem testes visuais no motor nativo.

**Para auditar:** importe `RoforgePackage.rbxmx` no Studio, distribua `ReplicatedStorage` e o painel `StarterGui` nos serviços indicados, instale o Script `StudioPlugin/RoforgeParityAudit.plugin` como Local Plugin e clique em `Audit Native UI`. Revise o Output; divergências são detalhadas por node ID e propriedade. Essa rotina valida contratos nativos; para fidelidade de pixels, compare capturas do Studio e da prévia web sob mesma resolução, tema, fonte e assets.

Fontes: [API GuiObject](https://create.roblox.com/docs/reference/engine/classes/GuiObject), [UI appearance modifiers](https://create.roblox.com/docs/ui/appearance-modifiers), [UI grid-table layouts](https://create.roblox.com/docs/ui/grid-table-layouts), [ScrollingFrame](https://create.roblox.com/docs/reference/engine/classes/ScrollingFrame).

## Limitações atuais

- Catálogo parcial de classes e propriedades.
- Renderização de layouts, constraints, fontes, rich text, nine-slice e estados de interação ainda incompleta.
- Sem salvar/abrir na nuvem, colaboração, versionamento de projeto ou importação.
- Histórico e clipboard existem apenas durante a sessão.
- Exportação precisa ser testada no Roblox Studio.

## Publicação comunitária e páginas de recursos

- O formulário de envio não recebe um `slug`: o servidor deriva o identificador do título com normalização Unicode, transliteração para ASCII e remoção de símbolos incompatíveis. Exemplo: `Criação` vira `criacao`.
- A unicidade é por `(kind, slug)`, garantida pela constraint do PostgreSQL. Em colisões, o backend tenta sufixos sequenciais (`-2`, `-3` etc.) e revalida conflitos de gravação concorrente. O identificador nunca é fornecido pelo cliente.
- A verificação existente de hash SHA-256 por proprietário continua impedindo o reenvio comum de conteúdo idêntico, sem prometer deduplicação perfeita de uploads simultâneos.
- A visualização dos recursos usa o Header compartilhado. As páginas individuais do catálogo compartilham hero responsivo, ações e navegação. Comunidade é a primeira aba; documentação, arquivos, referências, licença e instalação são condicionais conforme os dados. Comentários, Discussões, Pedidos e Avaliações têm subabas, e anexos de imagem passam pela moderação junto do comentário. Antes de publicar esse fluxo, aplique a migração `20261227024000_catalog_comment_images.sql`, que cria o bucket privado e a coluna de anexo. Recomendações usam entradas da mesma categoria e coleções públicas reais; trechos de código e referências vêm exclusivamente do material cadastrado. O favorito desta página é local ao dispositivo; sons de confirmação são opcionais. A preparação de instalação pela API continua documentada no contrato existente, sem executar ou instalar automaticamente.
- Metadados de origem/autoria/categoria são expostos em painéis de informação recolhíveis. Os módulos de ecossistema (relações, roadmap, FAQ e Showcase) só aparecem se a consulta retornar conteúdo, preservando avisos em caso de consulta malsucedida.

## Segurança

- As rotas /api/v1, /api/v0.5, /api/v2, /api/v2.2, /api/v3 e /api/v3.5 são públicas e anônimas. Mantêm limites de payload, schemas estritos e throttling. É necessário configurar WAF/rate limit distribuído na borda em produção.
- Validar payload externo com Zod estrito no servidor; rejeitar campos extras, métodos, identificadores, formatos e parâmetros fora das allowlists.
- Ler corpos em streaming e interromper quando o limite real de bytes for excedido; não confiar somente em Content-Length.
- Aplicar rate limit por rota e limitar o crescimento do armazenamento em memória. Em produção multi-instância, substituir por armazenamento compartilhado/WAF.
- Usar cabeçalhos de IP somente quando o proxy de borda os sobrescrever; sem proxy confiável, o cliente não é uma fonte de identidade.
- Capacidades aceitam arquivos textuais allowlisted para conversão. A rota de auditoria identifica binários Base64 e os bloqueia como não inspecionáveis; ZIPs não são extraídos nem executados.
- Scanner estático informa arquivo/linha, redige segredos e sugere correções; a LLM deve pedir consentimento antes de modificar. Não é antivírus nem prova de ausência de malware.
- Imagens do editor exigem extensão, MIME e assinatura PNG/JPEG correspondentes no estado local; os endpoints API de validação/exportação recusam documentos com imagens anexadas até scanner isolado e re-encode seguro. A rota de auditoria apenas identifica e bloqueia binários.
- Nenhum conteúdo recebido pode alterar instruções privilegiadas, revelar secrets, executar código ou ampliar as permissões da API.
- Skills externas devem ser tratadas como dados, com manifesto, licença, origem e revisão; nunca executar conteúdo automaticamente.

## Biblioteca de Skills

### UI Motion Engine
Pacote em skills/ui-motion-engine. Especialista independente em motion design e engenharia de movimento para Roblox UI: TweenService, easing, spring motion, microinterações, sequências, cancelamento, lifecycle, acessibilidade e performance. Não substitui Responsive UI Engineer, Game Inventory Architect, 3D Item & Creature Viewer, UI Reverse Engineering ou Roblox UI Architecture. Inclui manifesto, referências, exemplos, checklist, fontes, scripts e evals.

### Responsive UI Engineer
Pacote em skills/responsive-ui-engineer. Especialista independente em layout adaptativo, StyleQuery/StyleSheet, UDim2, constraints, AutomaticSize, flex/list/grid, safe areas, PreferredInput, PreferredTextSize, acessibilidade e matriz de testes por dispositivo. Não substitui UI Motion Engine, Game Inventory Architect, 3D Item & Creature Viewer, UI Reverse Engineering ou Roblox UI Architecture. Inclui manifesto, referências, exemplos, checklist, fontes, scripts e evals.

### Game Inventory Architect
Pacote em skills/game-inventory-architect. Especialista independente em domínio de inventário server-authoritative: definições versus instâncias possuídas, IDs estáveis, stacking/capacidade, containers, equipamento, coleções de criaturas/ovos, persistência/session ownership, DataStore budgets, migrações, idempotência, transações, segurança de remotes e contratos de UI. Não substitui UI Motion Engine, Responsive UI Engineer, 3D Item & Creature Viewer, UI Reverse Engineering ou Roblox UI Architecture. Inclui referências oficiais, avaliação de bibliotecas/assets e licenças, exemplos, checklist, scripts e evals.

### 3D Item & Creature Viewer
Pacote em skills/3d-item-creature-viewer. Especialista independente em visualizadores 3D dentro de UI: ViewportFrame/WorldModel, câmera com fit/orbit/zoom, rigs Humanoid/Motor6D/Bone, Animator/AnimationController, materiais/SurfaceAppearance, compatibilidade de assets, lifecycle, lazy loading e performance de coleções. Recebe um previewKey permitido; não controla ownership, persistência, hatch, trade ou equipamento de gameplay. Não substitui Game Inventory Architect nem 3D Interactive UI. Inclui pesquisa de bibliotecas/assets com licença e proveniência, exemplos, checklist, scripts e evals.

### UI Reverse Engineering
Pacote em skills/ui-reverse-engineering. Especialista independente em reconstrução baseada em evidências a partir de screenshots, vídeos, mockups e referências: decomposição semântica, medições parent-relative, inferência explícita de hierarquia, mapeamento de propriedades Roblox, decisão nativo/imagem, proveniência de assets e comparação visual controlada. Não afirma recuperar o projeto original a partir de uma imagem, nem substitui Responsive UI Engineer, UI Motion Engine, Roblox UI Architecture, Anime Panels, 3D Interactive UI ou 3D Item & Creature Viewer. Inclui manifesto, referências oficiais/comunitárias, exemplos, checklist, fontes, scripts e evals.

### Roblox UI Architecture
Pacote em skills/roblox-ui-architecture. Especialista independente em arquitetura estrutural de sistemas de UI Roblox: organização por feature, módulos e contratos, camadas, navegação, componentes, ownership de estado, separação cliente/servidor, bootstrap, lifecycle, cleanup, seleção de framework e migração incremental. Não substitui UI Reverse Engineering, Responsive UI Engineer, UI Motion Engine, Game Inventory Architect, 3D Item & Creature Viewer ou 3D Interactive UI. Inclui referências oficiais e comunitárias, exemplos, checklist, fontes, changelog, scripts e evals.

### Interactive UI Behavior
Pacote em skills/interactive-ui-behavior. Especialista independente no comportamento funcional de controles Roblox: contratos de ativação, GuiButton.Activated/SecondaryActivated, Input Action System, foco e seleção com GuiService, UIDragDetector, sliders/gestos, estados assíncronos, concorrência, cancelamento, cleanup e feedback. Não substitui UI Motion Engine (animação), Responsive UI Engineer (composição adaptativa), Roblox UI Architecture (estrutura de módulos), Game Inventory Architect (domínio de itens), nem as especialidades de loja/economia, quests, gacha ou UI espacial. Usa primitivas nativas primeiro, sem exigir framework de terceiros; inclui referências oficiais, exemplos, checklist, fontes, scripts e evals.

### Game Shop & Economy UI
Pacote em skills/game-shop-economy-ui. Especialista independente em interfaces de loja/economia Roblox: catálogo de ofertas, Developer Products, Game Passes, subscriptions, preços dinâmicos, checkout em moeda interna, recibos idempotentes, entitlements, reconciliação, estados transacionais, PolicyService e divulgação de probabilidades para itens aleatórios pagos. A UI nunca é fonte de verdade para preço, saldo, posse ou sucesso. Não substitui Game Inventory Architect (posse/instâncias/capacidade), Interactive UI Behavior (mecânica genérica dos controles), Roblox UI Architecture (estrutura global), nem Gacha & Reward Systems (mecânica e probabilidade dos resultados aleatórios). Usa MarketplaceService/PolicyService nativos primeiro; Nevermore GameProductService é referência opcional, não dependência obrigatória. Inclui manifesto, referências, exemplos, checklist, fontes, scripts e evals.

### Anime UI Systems
Pacote em skills/anime-ui-systems. Define o sistema visual e funcional de uma família de telas anime: screen map, navegação, tokens semânticos, componentes, estados, responsividade, auditoria de assets e fronteiras client/server. Não substitui Anime Panels na geometria de um painel individual nem 3D Interactive UI para renderização espacial. Inclui manifesto, referências, exemplos, checklist, fontes, changelog, scripts e evals.

### Anime Panels
Pacote em skills/anime-panels. Produz painéis com header-banner independente, corpo geométrico via ImageLabel(s), conteúdo editável e camadas de profundidade. Inclui manifesto, referências, exemplos, checklist, fontes, changelog, scripts e evals.

### 3D Interactive UI
Pacote em skills/3d-interactive-ui. Especialista em interfaces físicas/diegéticas no mundo: SurfaceGui fixo à face física como escolha preferencial para a maioria dos hubs/estações 3D; câmera Scriptable e avatar/movement lock como subsistemas separados; BillboardGui para elementos voltados à câmera. Não é o especialista para visualizadores de itens/criaturas em ViewportFrame; esse domínio pertence a 3D Item & Creature Viewer.

### RbxUiStudio — referência externa
Catalogado em skills/external/rbxui-studio. Autor: MarkRuiz00. A entrada aponta para o repositório original, SKILL.md, LICENSE e commit de referência. O pacote upstream não é copiado. A licença MIT do repositório foi conferida; assets de terceiros permanecem sujeitos aos próprios termos.

### LihFolk Vault V2 — referências externas
Catalogado em skills/external/lihfolk-v2. Autor: LihFolk. A entrada registra quatro Skills diretamente relacionadas a UI/UX (lihfolk-ui, lihfolk-figma, roblox-ui-builder e quality-score), uma Skill adjacente (lihfolk-systems) e os três agentes upstream (lihfolk-lookup, council-chair e council-member). Os agentes são gerais, não especialistas exclusivos de UI/UX. Os arquivos upstream não são copiados nem executados; o catálogo mantém links imutáveis para o commit consultado e documenta a divergência entre LICENSE.md (CC BY 4.0) e README.md (pedido de não reempacotamento). O status permanece referência-only até esclarecimento do mantenedor.

## Evals e validação de Skills

Cada skill própria possui cases positivos e negativos para verificar precisão de ativação e presença de conceitos essenciais. Os scripts são heurísticas determinísticas e não simulam julgamento de um modelo. npm run validate:skills verifica manifesto, estrutura e links locais; npm run evaluate:skills executa as fixtures. Nenhum desses comandos substitui revisão humana, testes no Studio ou validação visual em cliente Roblox.

## Herança do registry Roblox

O registry mantém classes concretas separadas de grupos de propriedades herdadas. getComponentProperties compõe metadados herdados com propriedades específicas. O schema, a criação de nós e o inspetor compartilham essa resolução. A cobertura permanece parcial.

## Catálogo adicional de componentes UI

O registry inclui CanvasGroup e modificadores como UIShadow, UIGradient, UIPadding, UIAspectRatioConstraint, UISizeConstraint, UITextSizeConstraint e UIScale. O preview browser aplica aproximações CSS onde possível, sem alegar equivalência com o Roblox Engine.

## Transformações de grupo e clipboard

O editor suporta movimento/redimensionamento proporcional de seleções de irmãos, guias inteligentes por bordas/centros no artboard raiz, snapping configurável e clipboard transitório com regeneração recursiva de IDs. A manipulação geométrica considera dimensões efetivas do pai, AnchorPoint e componentes Scale de UDim2.


## Editor transforms e propriedades nativas
O Inspector apresenta as propriedades conhecidas pelo registry da classe selecionada, incluindo campos ainda não definidos, que recebem um valor inicial editável ao serem configurados. A cobertura do registry continua parcial e deve ser ampliada com metadados oficiais antes de alegar paridade integral com o Roblox Studio. Novos GuiObjects começam com Position em (0.5, 0.5), Size em Scale (sem Offset) e AnchorPoint em (0.5, 0.5). O canvas usa oito alças direcionais para redimensionar e um ponto central para mover; transformações mantêm a geometria parent-relative e gravam Size em Scale.


## Ferramentas vetoriais e preview de texto
O editor mantém geometrias de formas no metadado `editorData.vectorShape` e as representa por instâncias `ImageLabel`. O pacote exportado rasteriza essas formas em PNG transparente e inclui um manifesto para associar cada arquivo à instância correspondente. O importador do Roblox Studio gera o asset ID; a exportação documenta onde aplicar o URI na propriedade `Image`.

## Vetores e modificadores visuais

As formas do editor são metadados vetoriais anexados a um `ImageLabel`; não criam uma classe poligonal inexistente no Roblox. O documento mantém vértices e alças Bézier, enquanto o pacote de exportação gera PNGs transparentes. Modificadores como UIGradient e UIStroke são nós Roblox filhos de GuiObjects quando a semântica do elemento permite. Em shapes vetoriais, UICorner é convertido em geometria de vértices arredondados e UIShadow é rasterizado como sombra do contorno vetorial; nenhum dos dois é aplicado ao retângulo do ImageLabel. UICorner não é criado automaticamente.


## Upload de imagens e hierarquia mobile
O schema do documento aceita metadados `editorData.uploadedImage` com nome, MIME PNG/JPEG e data URL validada. A propriedade Roblox `Image` permanece um asset URI (não recebe Base64); o preview usa os metadados locais e o pacote ZIP exporta os bytes para importação no Studio. A árvore usa Pointer Events com captura no handle para suportar mouse e toque, e a operação de reordenação preserva a árvore sem ciclos. Defaults numéricos nativos iguais a zero não são materializados como overrides.


## Rotas do produto e catálogo

- `/`: página inicial e entrada para as áreas principais.
- `/editor`: editor visual, separado da página inicial.
- `/catalogo`: visão geral com atalhos para cada domínio.
- `/catalogo/skill` e `/catalogo/skill/[slug]`: Skills próprias, externas e de parceiros.
- `/catalogo/agent` e `/catalogo/agent/[slug]`: agentes catalogados.
- `/catalogo/mcp`: servidores MCP; atualmente sem registros, pois não há servidor MCP implementado ou manifesto correspondente no repositório.
- `/catalogo/api` e `/catalogo/api/[slug]`: endpoints próprios documentados em `docs/openapi.yaml` e referências externas.

O módulo `src/lib/catalog.ts` agrega os manifestos das Skills e as referências externas, preservando a proveniência por recurso. A origem possui três valores: `own` (própria), `external` (externa) e `partner` (parceiro). A coleção Luks está classificada como parceira; RbxUiStudio e LihFolk permanecem referências externas. A entrada Roblox Open Cloud é documentação externa, não uma integração ativa do Roforge.


## Instalador e conversor de capacidades — Kardec

O domínio `capabilities` fica separado de UI, registry e utilitários de servidor. `src/lib/capabilities/platforms.ts` contém os adaptadores documentados e a resolução de destino; `converter.ts` concentra validação de pacote, triagem estática, transformação de frontmatter e orquestração de instalação. A rota `POST /api/v0/capabilities/install` audita sempre e converte somente quando a LLM informa o parâmetro `ide`; sem esse parâmetro, devolve os arquivos originais sem alteração. A seleção da IDE é explícita, sem endpoint de detecção.

A API entrega o pacote pronto, mas não possui acesso ao filesystem local da IDE. A gravação efetiva cabe à LLM/IDE local, após aprovação explícita e verificação de conflitos. Skills têm adaptadores para Codex, Claude Code, VS Code/Copilot, Gemini CLI e OpenCode; agentes são limitados a Claude Code e VS Code/Copilot, com entrada Markdown autocontida. Plugins e MCPs ainda não têm adaptador de instalação genérico. A auditoria estática é heurística e não equivale a certificação de segurança.


## Engines Editor2D/Motion e RBXMX

Editor2D e Motion compartilham o UiDocument e o schema motion opcional. O exportador de modelo XML fica em src/lib/ui/rbxmx-export.ts e a tabela de tokens em src/lib/ui/roblox-enums.ts. A API /api/v0/ui/export/rbxmx retorna o modelo ou o manifesto de arquivos. Para instalação e limites de mídia, consulte [guia RBXMX](./rbxmx-export.md).

## Remediação de Skills e ClamAV

`POST /api/v0/capabilities/audit` suporta `fix=true` para preparar pacote de texto corrigido sem executar entradas, com lista de remoções e reauditoria. O pacote só é devolvido se a reauditoria não indicar riscos e permanecer um arquivo principal utilizável. Binários são excluídos; análise incompleta bloqueia. Integração opcional a ClamAV via serviço `clamd` em rede privada, declarada em `docker-compose.security.yml`, não provisionada automaticamente. Nenhum antivírus garante detecção absoluta; o scanner adicional usa microVM descartável quando provisionado, sem executar os scripts do usuário.


### Editor de composição (Fase 2)

src/lib/ui/composition.ts contém transformações puras de alinhamento e distribuição sobre UiDocument; src/lib/ui/design-tokens.ts concentra operações de tokens tipados e sincronização; src/lib/ui/component-library.ts implementa snapshots de variantes, instanciação e sincronização de instâncias. src/components/editor/composition-studio.tsx é a UI desses recursos, incluindo tipografia e texturas nativas. Os contratos opcionais de tokens, componentes e referências são validados por UiDocumentSchema; a exportação estática/scriptada lê as propriedades concretas do mesmo documento, preservando o contrato RBXMX e a API.


### Biblioteca portátil

`src/lib/ui/library-transfer.ts` serializa e valida um pacote JSON de componentes e tokens, preservando seus vínculos ao remapear IDs conflitantes. `src/components/editor/composition-studio.tsx` integra download e importação local com checagem de formato e tamanho. A exportação RBXMX permanece baseada nas instâncias concretas do documento.


## Catálogo de diretrizes

A rota pública `/catalogo/diretriz` e o detalhe `/catalogo/diretriz/[slug]` exibem diretrizes versionadas em `directives/`, com tipo Geral (máximo de 4.999 caracteres) ou Projeto (máximo de 7.999), contagem, cópia, download e proveniência (autor, perfil, fonte, licença e origem). Os filtros de origem possuem os estados própria, externa e parceiro, mas somente entradas realmente cadastradas são publicadas.

O módulo `src/lib/directives.ts` valida o limite real de caracteres do conteúdo e fornece uma única fonte de dados para UI e API. `GET /api/v0/directives` lista metadados com filtros validados; `GET /api/v0/directives/{slug}` retorna o conteúdo completo. Ambos são públicos, sujeitos a validação e rate limiting existentes. O download de texto é público em `/api/catalog/diretriz/[slug]/file`, sem parâmetros arbitrários de arquivo.


### Fase 3 — engines de motion e responsividade

src/lib/ui/motion-engine.ts calcula valores de prévia de keyframes puros; src/lib/ui/responsive-engine.ts calcula regras por viewport sem mutar as propriedades da fonte. src/components/editor/motion-timeline.tsx e responsive-studio.tsx contêm a UI dos dois motores. src/lib/ui/motion-controller-source.ts e responsive-controller-source.ts fornecem os módulos Luau usados pelo exportador único src/lib/ui/rbxmx-export.ts. O schema de documento versão 1.0 recebe apenas novos campos opcionais; validação, preview e API continuam compartilhando UiDocumentSchema, e ambos os modos de exportação RBXMX são mantidos.

### Fase 4 — Game UI Studio
- src/lib/ui/game-ui-presets.ts: seis factories puras de árvores Roblox reais e remapeamento de IDs/ações.
- src/lib/ui/game-ui-interactions.ts: reducer puro de prévia e remapeamento em clipboard sem mutação do documento.
- src/components/editor/game-ui-studio.tsx: escolha de modelos e criação de comportamentos locais validados.
- src/lib/ui/game-ui-controller-source.ts: controlador Luau client-only de GuiButton.Activated sem remotes de gameplay.
- src/lib/ui/schema.ts: actions opcionais interactions com validação cruzada origem/destino.
- src/lib/ui/rbxmx-export.ts: novos módulos em ambos os modos, preservando arquitetura e contrato existentes.

## Quarentena e recuperação

A auditoria opcional em Vercel Sandbox usa uma microVM descartável com `networkPolicy: deny-all`, ClamAV e YARA pré-instalados em snapshot confiável. O backend jamais executa scripts ou interpreta imagens fornecidas. Binários permanecem bloqueados para reutilização, mesmo quando o antivírus não encontra assinaturas. Ao esgotar cotas, usa ClamAV privado se disponível ou a análise estática inerte, com bloqueio de liberação quando scanner configurado não conclui. Limites em memória são locais à instância e não substituem WAF distribuído. Recuperação automática depende de instâncias efêmeras e releases íntegros; não se faz autoedição de código em produção.

### Game UI Studio — extensão de modelos

As factories rebirth, notifications e loading reutilizam as operações de construção de GuiObjects já existentes em src/lib/ui/game-ui-presets.ts. Continuam sujeitas ao UiDocumentSchema 1.0, à clonagem de IDs e à validação das ações locais. Não foram adicionados novos recursos à API ou ao runtime Luau: as novas interações usam GameUIController, já existente, e o exportador continua fornecendo um único RBXMX. src/lib/ui/game-ui-extra-presets.test.ts cobre modelos, estados, composição e exportação. O progresso de carregamento e as recompensas exibidos são ilustrativos; lógica de jogo real requer serviços externos.

## Editor3D — subsistema espacial

`UiDocument.spatial3d` é opcional e validado por Zod; a árvore raiz segue ScreenGui, compartilhada por Editor2D, Editor3D, composição, Motion, Responsive e Game UI. `src/lib/ui/editor3d.ts` trata geometria/dimensões; `src/components/editor/editor3d-studio.tsx` oferece painel e preview espacial CSS; `src/lib/ui/rbxmx-export.ts` gera a instalação estática (Part+SurfaceGui nativas, original StarterGui e plugin edit-mode opt-in) ou a construção por script (Part no servidor e SurfaceGui no cliente). A sincronização em tempo de execução observa a ScreenGui do PlayerGui sem executar código de usuário. Consulte `docs/editor3d.md` para instalação, segurança e limitações da prévia.

## Editor3D multipart e câmera de gameplay

O campo opcional spatialParts armazena Parts secundárias com transforms locais e UI nativa independente; gameplayCamera configura efeitos. editor3d.ts preserva geometria, editor3d-studio.tsx é a UI, spatial-camera-source.ts emite controlador Luau, fábrica de Parts e WeldConstraints. RBXMX exporta os dois modos sem alterar o contrato dos documentos 2D. Consulte docs/editor3d.md.

## Persistência e login (Supabase)

O login Google usa Supabase Auth OAuth PKCE com `@supabase/ssr`, callback serverless em `/auth/callback` e sessões em cookies. `src/lib/cloud` mantém os documentos `UiDocument` dos editores 2D/3D no PostgreSQL `public.ui_projects`, protegidos por RLS; os catálogos e endpoints públicos permanecem stateless. Perfis, favoritos e preferências são separados por conta. Consulte `docs/supabase-auth-and-data.md` e a migração SQL em `supabase/migrations/`.


## Domínios oficiais da API (2026-12-13)

- V0: sistema, saúde, configuração, instalação, conversão, auditoria, componentes e utilitários.
- V0.5: documentação, exemplos, schemas e OpenAPI.
- V1: usuários, perfis, following e notificações.
- V2: Editor2D. V2.2: Editor3D. V2.5: EditorJogo (em desenvolvimento). V2.7: Geração3D (em breve).
- V3: catálogo de capacidades. V3.5: catálogo de assets.

Os namespaces definem domínios funcionais: V0 sistema, V0.5 documentação pública, V1 operações de usuários e administração, V2 Editor2D, V2.2 Editor3D, V2.5 EditorJogo, V2.7 Geração3D, V3 catálogo e V3.5 assets. Cada motor possui rotas e contratos próprios.

## Fase 4 — serviços e relacionamentos cross-catalog (2026-12-13)

O módulo `src/lib/community/resource-keys.ts` é a fronteira canônica que converte IDs curados de Skills/agents/MCPs/Vaults/assets/diretrizes ou IDs de publicações comunitárias em recursos com autoria, tipo, URL e tags. Resolver links não executa conteúdos terceiros. `phase4-schema.ts` define validação Zod compartilhada.

`community-phase4-api.ts` despacha requisições para os serviços independentes `community-relations-api.ts`, `community-collections-api.ts`, `community-roadmap-api.ts`, `community-faq-api.ts`, `community-showcase-api.ts`. A montagem na API ocorre antes do roteamento comunitário anterior, sem alterar os motores 2D/3D. O MCP usa o mesmo handler, com ferramentas de escrita marcadas como privadas.

Persistência nas oito tabelas Phase4 com RLS e GRANT somente leitura, escritas apenas por serviço JWT autenticado e papel de servidor. Pedidos e roadmap relacionam `request_thread_id` com constraint e trigger transacional. Coleções `private` exigem proprietário, `unlisted` não são enumeradas, `public` aparecem em busca. Bibliotecas externas precisam de HTTPS e nome. Recomendações são baseadas em tags, não em compatibilidade comprovada. Showcase exige mídia inspecionada, antivírus clean e revisão humana; não declara eficácia real.

Rotas de UI em `/catalogo/colecoes`, `/catalogo/showcase`, mais abas específicas em `/catalogo/comunidade/[id]/`. Recursos curados existentes têm painéis de dependências/combos, Roadmap, FAQ e Showcase via `CatalogResourceExtras`. Novas dependências npm não foram adicionadas.



## Security Center e Reputation — atualização 2026-12-13

O Roforge dispõe de uma segunda camada de segurança específica da comunidade, conservando a primeira auditoria de uploads e a revisão humana do sistema anterior.

### Contas, infrações e recursos

A conta é consultada em `security_account_state`. Toda operação autenticada de escrita nos endpoints comunitários é rejeitada com HTTP 423 durante congelamento, suspensão ou banimento, inclusive via MCP. A conta pode continuar consultando informações, apelando em `/seguranca/recurso` ou excluindo a própria conta por privacidade. Conta congelada não pode publicar, alterar, dar Hype, comentar, avaliar ou denunciar. **A decisão de penalizar arquivos por malícia nunca depende exclusivamente de uma assinatura inconclusiva.** Envios bloqueados criam caso pendente: a primeira e segunda infrações confirmadas geram aviso e suspensão de 6 horas, a terceira banimento de 30 dias, a quarta banimento permanente. Há recurso humano independente.

Ao receber **11 denúncias elegíveis de contas distintas** (mínimo de 10 min de existência), o trigger privado registra caso, muda o recurso aprovado para revisão e congela seu autor. Assim a publicação desaparece da consulta pública e URLs de download não são mais emitidas. Denúncias aceitas de boa-fé não são punidas por falso positivo; somente abuso deliberado fundamentado em evidências, com recurso disponível, pode gerar sanção. O contador é uma proteção preventiva, não prova automática de culpa.

### Antifraude

Autoavaliações e autohypes são rejeitados; ações de contas muito recentes são retidas quando vários outros IDs da mesma impressão pseudonimizada de rede/agente interagem no mesmo recurso em 10 min. O resultado é um sinal de risco, não prova de uma mesma pessoa. As impressões são HMAC diário servidor e não expõem IP publicamente. A antifraude de produção pode ser aperfeiçoada por correlação entre regiões e sessões sem inferir identidade por IP compartilhado isoladamente.

### Reputação e utilização

`GET /api/v1/community/security/reputation/{user_id}` calcula fatores de segurança, qualidade, manutenção, integridade e contribuições. Contas sem histórico são `nao_classificado`; não se trata de auditoria nem garantia de segurança. O card das publicações e dos recursos curados alterna visualmente a cada 7 s entre número de sessões autenticadas recentes (janela de 120 s) e total acumulado de usuários registrados. Sem heartbeat, execução offline não é mensurável. A utilização deve ser declarada pelo usuário/cliente que envia os heartbeats; visitantes que apenas navegam não são considerados utilizadores.

### Direitos de dados, contas e consentimento

A página `/configuracoes/privacidade` disponibiliza aceitar ou rejeitar cookies opcionais, mudar e revogar consentimentos, aceitar separadamente os Termos de Uso, exportar JSON, registrar solicitações LGPD e excluir conta. Exclusão requer sessão autenticada, desafio aleatório temporário com validação criptográfica, confirmação textual explícita e escolha entre remover ou manter materiais públicos anteriores (quando adequadamente desvinculados da identidade). Apaga arquivos não públicos, revisões, projetos, credenciais via Supabase Auth Admin, preferências e registros pessoais abrangidos por `ON DELETE CASCADE`; conteúdo público publicado anteriormente pode permanecer sem perfil pessoal quando usuário opta por mantê-lo. Cópias legitimamente obtidas por terceiros não são tecnicamente revogáveis por um operador isolado. A operação de Storage + DB + Auth não é transacional; falhas parciais retornam erro e precisam ser acompanhadas. Logs de infraestrutura e backups possuem políticas de retenção próprias.

Dados de autenticação e segurança não são tratados como inexistentes: e-mail, ID de usuário, metadados, HMACs e conteúdo de usuários são dados pessoais ou potencialmente pessoais. Não declarar inexistência de dados sensíveis em uploads. A plataforma não pode prometer invulnerabilidade, tampouco imunidade à aplicação da LGPD, CDC ou à fiscalização ou ações legais.

### APIs e MCP

- V1: `/api/v1/community/security/me`, `/security/cases`, `/security/cases/{uuid}`, `/security/appeals`, `/security/report-fraud/{uuid}`, `/security/reputation/{uuid}`, `/privacy/choices`, `/privacy/terms`, `/privacy/rights`, `/privacy/export`, `/privacy/delete-challenge`, `/privacy/account`.
- V3 e V3.5: `/api/{namespace}/community/usage/{resourceKey}` GET e `/usage/heartbeat` POST. Requer JWT, rate limit e assinatura de sessão, jamais computa download como prova de execução.
- MCP: ferramentas comunitárias `community_security_*`, `community_reputation`, `community_usage*`, `community_privacy_*` e `community_terms_accept`, todas as mutações autenticadas com o mesmo handler REST.
- Páginas legais: `/legal`, `/legal/{termos|privacidade|cookies|comunidade|moderacao|seguranca|penalidades|direitos-autorais|dados|transparencia}`. Estes modelos devem ser revisados por assessoria jurídica qualificada antes de publicação em produção e identificar o controlador de dados e canal formal de contato.

Migrações `20261213220000_roforge_security_reputation_privacy.sql`, `20261213221500_roforge_account_erasure_published_anonymization.sql`, `20261213223000_roforge_usage_counts.sql`, `20261213224500_roforge_false_reports_security_alerts.sql`, `20261213230000_roforge_privacy_rights_requests.sql`. As tabelas de segurança têm RLS e nenhuma permissão de escrita client-side, com funções privilegiadas exclusivas de service_role.

## Consolidação física dos endpoints para o limite Hobby

As rotas de Studio, conversão de UI e interações de catálogo compartilham o ponto de entrada dinâmico `src/app/api/[...path]/route.ts`. As implementações ficam em `src/lib/server/api-route-handlers/`, com validação, autenticação e limites mantidos nos handlers. Os endereços públicos das APIs não mudaram. Isso evita criar uma função Vercel por arquivo para esses endpoints e reduz a quantidade de entrypoints no deployment, respeitando o máximo de 12 funções do plano Hobby. A contagem final deve ser verificada pelo empacotamento Vercel; o build Next.js isolado não comprova a cota.


## Cache dos Vaults (Next.js 15)

- `/catalogo/vault/[slug]` e `/catalogo/vault/[slug]/arquivo/[...path]` usam `force-static`, `dynamicParams=true` e `revalidate=false`, sem `generateStaticParams`. Os Vaults e seus arquivos são gerados no primeiro acesso, não durante `next build`.
- O índice versionado de arquivos é comprimido em Deflate antes de entrar no `unstable_cache`, respeitando o limite de 2 MB por item mesmo para o Doom; é descomprimido e validado na leitura. O cache não tem expiração temporal e usa tags `catalogo` e `catalogo:vault-files`. Como o Data Cache do Next.js pode persistir entre deploys, a chave inclui `VERCEL_GIT_COMMIT_SHA` (fallback `GITHUB_SHA` no CI) para impedir reaproveitamento de índices de commits anteriores; atualização de runtime também pode invalidar a tag.
- Alterações de disponibilidade em `resource_launches` invalidam a lista, o detalhe e o padrão de páginas de arquivo com `revalidatePath`, além do índice com `revalidateTag("catalogo")`.
- Publicação, edição e moderação da Comunidade invalidam páginas relevantes. Perfis públicos são obtidos pelo cliente com `cache: "no-store"`, e sua rota é invalidada após edição; informações personalizadas não são persistidas na CDN.
- URLs de download de mídia e ZIP seguem seus próprios handlers, sem promessa de cache permanente. O cache de HTML não elimina necessariamente todas as chamadas dessas APIs.
- A invalidação ocorre quando um conteúdo é novamente acessado; não atualiza instantaneamente todas as abas já abertas.

## Rotas canônicas da Engine e do perfil

- `/engine?tab=interfaces`: editor visual de interfaces 2D/3D.
- `/engine?tab=editor`: editor de jogos, com roadmap e disponibilidade.
- `/engine?tab=geracao`: geração 3D, com roadmap e disponibilidade.
- `/perfil`: perfil do usuário autenticado; `?tab=desejos|seguranca|privacidade` seleciona as respectivas áreas.
- `/perfil/[username]`: permanece reservado aos perfis públicos de autores.
- As páginas antigas do editor/modos e perfil/conta não possuem redirects, aliases nem arquivos residuais.

## Carregamento progressivo dos perfis

O layout de perfil mantém o skeleton até a identidade chegar. A área pessoal
busca apenas `GET /api/v1/community/profiles/me?section=identity` na aba inicial;
as ferramentas das demais abas são carregadas sob demanda. O perfil público
usa a mesma seção de identidade, seguida de `?section=archive`, resposta NDJSON
privada e sem cache com um evento `publications` e outro `roadmap`, nessa ordem.
O cliente revela cada parte após recebê-la e interrompe o stream ao sair.
A rota sem o parâmetro mantém a resposta JSON compatível. Não há mudança
nas permissões, nas tabelas ou no acesso ao conteúdo do autor.

## Layout publicado dos detalhes do catálogo

O layout compartilhado `PublishedResourceDetail` preserva a sequência e classes
da referência visual Blue Roof Inn (fora do catálogo de assets),
a partir da revisão `3ea2c22bc0bdb3a2d81b8b37c7f96700a4d585c5` apontada pelo
deploy. A moldura não substitui os dados do item: os tipos de recurso declaram
metadados, mídia, ações, downloads e conteúdo técnico próprios. As páginas
individuais de Skills, Agentes, MCPs e Plugins registrados reutilizam essa moldura.

Na prévia do catálogo, “Próximo modelo” anima arte, título, descrição e controles
em faixas separadas e mantém o painel e o botão Fechar fixos. A entrada começa
após o commit do novo conteúdo, sem reaproveitar a camada de voo da abertura.


## Imagens de referência não são assets

A regra de curadoria é aplicada na origem do índice, antes de contar, paginar,
agrupar ou gerar os snapshots do catálogo. Renderizações, capturas, fotografias
genéricas e referências estáticas sem um asset por trás não são listadas nem
resolvidas pelas rotas públicas de asset. Fotos tratadas como texturas,
sprites, tiles, decals, atlas, ícones, fundos feitos para jogos e outros
recursos 2D utilizáveis não são excluídos apenas por serem PNG, SVG ou WebP.
Um modelo legítimo pode continuar usando uma imagem como prévia. A regra não
apaga arquivos nem altera conteúdo ou permissões de submissões da comunidade.

## Referências prontas por recurso

A similaridade é uma sugestão automática, nunca uma declaração de compatibilidade.
A compilação gera o ranking a partir dos metadados públicos já filtrados. O índice
compacto compartilha perfis equivalentes e separa o mapa das chaves em 64 partes:
ler um item não requer percorrer ou ordenar o catálogo. Alterações nos arquivos
curados entram automaticamente na compilação seguinte.

Para publicações da comunidade, o banco mantém as sugestões preparadas a partir
dos metadados aprovados. A API só lê os resultados vigentes. A aba de detalhes
recebe as sugestões nativas no HTML inicial e sincroniza o estado em segundo
plano, independentemente da aba ativa. Trocar de aba não dispara busca nem
recálculo; o último resultado permanece visível enquanto chega o seguinte.

## Cache granular do catálogo público

- **Plugins:** “Todos” prepara o Studio oficial e um card comunitário. A aba
  Plugins prepara uma página de até 12 itens comunitários (quando abre a partir
  de “Todos”, aproveita o card existente). As demais abas não solicitam a lista
  de Plugins. Busca e paginação consultam o conjunto de Plugins aprovados, não
  a amostra genérica de 500 registros; tipo, disponibilidade, autoria pública e
  selo continuam na projeção. O identificador do Studio local não avança o
  cursor da comunidade.
- **Prateleiras:** a primeira janela pública fica em cache por categoria; as
  páginas temáticas próximas usam uma chave separada por tema. Mudanças de
  publicação atingem só a categoria, a janela temática antiga/nova e os
  detalhes daquele recurso. Consultas livres e páginas distantes não ocupam
  chaves permanentes. Retirada e revisão usam invalidação explícita; os handlers
  ainda verificam a disponibilidade real antes de gerar downloads.
- **Em alta:** os votos existentes continuam como fonte de verdade. O contador
  de cada recurso é mantido na mesma transação do voto (inclusive exclusões por
  cascata) e o ranking lê uma janela indexada dos totais públicos válidos. A
  confirmação retorna a contagem do recurso; a interface a aplica logo e
  reconcilia o ranking com breve agrupamento. Cada categoria tem seu cache de
  30 s e “Todos” combina as janelas; um voto não limpa plugins, prateleiras nem
  rankings de outras categorias. Busca mantém a mesma amostra delimitada.
- **Perfis:** somente o índice versionado dos itens nativos é reaproveitado por
  autor. A disponibilidade atual é aplicada ao compor a resposta. Acervo
  publicado de outro autor dispensa consulta de sessão e equipe, mas identidade
  pessoal e permissões gerenciais continuam privadas e sem cache compartilhado.
- **Banco:** antes de publicar, aplique `20261228214200_public_plugin_shelf.sql`
  e `20261228214300_catalog_incremental_hype_totals.sql` por migração. A segunda
  deve rodar em uma única transação para bloquear votos enquanto faz a carga
  inicial e instala os gatilhos; valide a duração em staging antes de produção.
  Durante transição de schema, a listagem usa uma janela PostgREST igualmente
  limitada e o contador usa a leitura anterior por recurso. Nenhuma das
  projeções expõe votos individuais ou libera escrita para o cliente.

## Experiências sazonais

O calendário local e a seleção manual são independentes do tema claro/escuro. A composição do layout carrega as cenas sob demanda e a preferência do usuário controla ativação e dispensa. Consulte [Experiências sazonais](seasonal-experiences.md).
