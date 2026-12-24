# Roforge — Roblox UI Forge

Roforge é um projeto open source para criar interfaces Roblox, com editor visual, APIs versionadas, catálogo integrado e recursos de comunidade. Skills, agentes, MCPs, APIs, assets, diretrizes e Vaults exibem sua origem e autoria.

## Editor visual

O motor visual oferece canvas 960 × 540, catálogo inicial de classes Roblox, árvore de camadas, inspector, movimentação e redimensionamento, pan/zoom, seleção múltipla, transformação de grupos, guias inteligentes, snapping configurável, clipboard transitório, desfazer/refazer, ferramentas vetoriais e exportação Roblox RBXMX, RBXM binário e FBX geométrico pelo diálogo do editor, além de JSON/Luau e pacote ZIP com assets PNG transparentes nas ferramentas correspondentes. A integração direta com Roblox Studio aparece como em breve.

O documento editado usa o mesmo schema versionado consumido pela validação e exportação da API. O preview é uma representação web aproximada, não uma emulação do Roblox Engine nem garantia de paridade visual pixel a pixel.

## Catálogo do produto

O site possui rotas independentes para cada área:
- `/` — página inicial.
- `/engines?tab=interfaces` — editor visual Roblox e acesso integrado aos modos.\n- `/engines?tab=editor` e `/engines?tab=editor/:slug` — modos adicionais, estados de disponibilidade e roadmap do Editor.\n- `/perfil` — perfil pessoal, desejos, segurança e privacidade no mesmo espaço.
- `/catalogo` — visão geral da biblioteca.
- `/catalogo/skill` e `/catalogo/skill/:slug` — Skills e documentação.
- `/catalogo/agent` e `/catalogo/agent/:slug` — agentes catalogados.
- `/catalogo/mcp` — servidores MCP registrados.
- `/catalogo/api` e `/catalogo/api/:slug` — contratos próprios e referências de APIs externas.
- `/catalogo/plugin` — catálogo de plugins e integrações (**em breve**; nenhuma listagem ou instalação disponível nesta etapa).
- `/catalogo/jailbreak` e `/catalogo/jailbreak/:slug` — pesquisa de ataques contra LLMs, com fontes e avaliações explicitamente não verificadas.
- `/catalogo/diretriz` e `/catalogo/diretriz/:slug` — diretrizes gerais e de projeto com autoria, proveniência, limite de caracteres, cópia e download.
- `/catalogo/vault`, `/catalogo/vault/:slug` e `/catalogo/vault/:slug/arquivo/:path*` — Vaults, visualização de arquivos, busca, download de materiais disponíveis e licença de uso explícita.
- `/catalogo/assets`, `/catalogo/assets/:category`, `/catalogo/assets/:category/:slug` — biblioteca de assets e categorias extensíveis (3D, 2D, R6, R15, VFX, UI, UX, SFX, música, animações, materiais, mapas, shaders).

O catálogo e a comunidade usam navegação integrada. A página inicial e o catálogo apresentam carrosséis de recursos por coleção; dentro de categorias, os próprios filtros são carrosséis de cartões selecionáveis, sem barras redundantes de chips. As origens **Próprias**, **Externas**, **Parceiros** e **Comunidade** permanecem disponíveis. A coleção de Luks é classificada como parceiro; referências de terceiros sem integração/redistribuição ficam como externas. O Roforge Mini MCP é stateless; sua disponibilidade remota depende de deploy autorizado.

## Jailbreaks de LLMs

O catálogo `jailbreaks/catalog.json` contém registros com proveniência, taxonomia, mitigações e exemplos textuais opcionais. Os exemplos são tratados como dados não confiáveis: nunca são executados nem enviados automaticamente a modelos. Não se afirma que um ataque é eficaz sem testes específicos e documentados. API pública: `GET /api/v3/jailbreaks` (filtros `q`, `category`, `origin`, `page`, `limit`) e `GET /api/v3/jailbreaks/{slug}`. MCP: `search(kind="jailbreak")`, `discover(domain="catalog")`, `describe(capability="jailbreak.entry")` e `execute(capability="jailbreak.entry",input={slug})`.

## Vaults e Assets

O catálogo de Vaults usa `vaults/catalog.json`. O Vanta V2.5 contém **3.285 arquivos originais**, restaurados em `vaults/vanta-v2-5/content` com o índice `vaults/vanta-v2-5/index.json` para navegação eficiente. Os três lotes ZIP foram verificados por SHA-256 e CRC antes da importação. As antigas cópias de `00 Start Here`, `01 UI` e `START HERE.txt` foram retiradas da raiz somente depois que seus hashes Git corresponderam aos arquivos do Vault. A estrutura Obsidian e as mídias permanecem intactas; scripts nunca são executados pelo catálogo.

O usuário declarou possuir autorização específica de compartilhamento gratuito, sem que isso altere automaticamente a licença original de uso pessoal. Downloads ZIP são divididos em pacotes de até 200 arquivos ou aproximadamente 16 MB (excepcionalmente um arquivo maior por pacote). As páginas de arquivos são dinâmicas para evitar geração estática de milhares de páginas. O nome Vanta V2.5 é a identificação fornecida pelo usuário e não representa uma versão comercial oficialmente confirmada.

Os endpoints `GET /api/v3/vaults/:slug/file?path=...` e `GET /api/v3/vaults/:slug/archive` servem, respectivamente, arquivos permitidos e ZIP do acervo completo em partes, com limites de tamanho e rate limits. A árvore de arquivos do Vault é somente leitura e impede acesso fora da pasta de origem.

O catálogo de Assets usa `assets/catalog.json`, validado com Zod, e somente aceita entradas com licença, fonte HTTPS, metadados e caminhos locais seguros para recursos autorizados em `public/assets/files/`.

Em 2026-12-15, o responsável declarou autorização específica para redistribuição gratuita de uma remessa de 15 arquivos de terceiros; tal declaração não altera os termos gerais dos autores. **Os 15 pacotes recebidos foram importados** para `public/assets/files/community/`, totalizando 16 arquivos físicos: 12 arquivos originais preservados, dois sistemas RBXM originais encapsulados em ZIP e o Stylized Tree dividido em dois ZIPs independentes inferiores a 100 MB. Tamanhos, hashes SHA-256 e CRC dos ZIPs foram conferidos no GitHub Actions; veja `assets/import-sources-2026-12-15.json`, `assets/stylized-tree-transfer.json` e `docs/assets/import-audit-2026-12-15.md`. O download utiliza `/api/v3.5/assets/{slug}/download` e, para o Stylized Tree, `?part=1` ou `?part=2`, com transmissão em fluxo para arquivos grandes. Nenhum script fornecido foi executado. A auditoria está em `docs/assets/import-audit-2026-12-15.md`. A coleção inicial contém oito imagens de referência do Vanta V2.5, cujos blobs já eram hospedados no GitHub; são **imagens WebP**, não meshes nem ScreenGuis editáveis. Imagens, vídeos e áudios têm prévias nativas quando cadastrados. Arquivos GLB aprovados contam com viewer WebGL interativo carregado sob demanda (Google model-viewer 4.4.0); imagens, vídeos e áudios utilizam controles nativos. Não catalogar assets do Vanta sem permissão.

## Diretrizes e API

O catálogo de diretrizes usa arquivos versionados em `directives/`, com metadados de autoria, perfil, licença, origem e fonte. Os filtros de origem distinguem próprias, externas e parceiros; categorias Geral (menos de 5.000 caracteres) e Projeto (menos de 8.000). Apenas diretrizes efetivamente cadastradas são exibidas, sem criar referências fictícias.

A API pública, sem autenticação, oferece `GET /api/v3/directives` (metadados, filtros `origin`, `scope`, `q`) e `GET /api/v3/directives/{slug}` (texto completo e metadados). O download público de arquivos versionados usa `/api/v3/catalog/diretriz/{slug}/file`. Consulte `docs/api/v3.yaml`.

## Biblioteca de Skills

### Skills próprias
- [Kardec — Skill & Agent Installer](skills/kardec-installer/SKILL.md): audita pacotes e entrega Skills/agentes no formato nativo quando a IDE é informada; sem IDE, preserva os arquivos originais.
- [UI Motion Engine](skills/ui-motion-engine/SKILL.md): motion design, TweenService, easing, spring motion, microinterações, sequências, cancelamento, acessibilidade e desempenho.
- [Responsive UI Engineer](skills/responsive-ui-engineer/SKILL.md): interfaces adaptativas, StyleQuery, breakpoints, layouts, safe areas, texto, input e testes por dispositivo.
- [Game Inventory Architect](skills/game-inventory-architect/SKILL.md): domínio de inventário, itens, coleções, criaturas, ovos, equipamentos, persistência, transações e segurança.
- [3D Item & Creature Viewer](skills/3d-item-creature-viewer/SKILL.md): visualizadores 3D com ViewportFrame, WorldModel, câmera, animações, compatibilidade de rigs e desempenho.
- [UI Reverse Engineering](skills/ui-reverse-engineering/SKILL.md): reconstrução de interfaces a partir de screenshots, vídeos e referências, com medições, inferência de hierarquia, decisão nativo/imagem e QA visual.
- [Roblox UI Architecture](skills/roblox-ui-architecture/SKILL.md): arquitetura modular de sistemas de UI, camadas, navegação, componentes, estado, ciclo de vida e fronteiras cliente-servidor.
- [Interactive UI Behavior](skills/interactive-ui-behavior/SKILL.md): comportamento funcional de controles, eventos, estados, input multiplataforma, foco, gestos, feedback assíncrono e cleanup.
- [Game Shop & Economy UI](skills/game-shop-economy-ui/SKILL.md): lojas, ofertas, moedas, Developer Products, Game Passes, assinaturas, recibos e transações confiáveis.
- [Anime UI Systems](skills/anime-ui-systems/SKILL.md): sistemas completos de UI anime, screen map, tokens, componentes, HUD, navegação e telas responsivas.
- [Anime Panels](skills/anime-panels/SKILL.md): painéis anime com headers inclinados, silhuetas geométricas e conteúdo editável em camadas.
- [3D Interactive UI](skills/3d-interactive-ui/SKILL.md): interfaces espaciais/diegéticas, terminais, hologramas, SurfaceGui, BillboardGui e interação 3D.

### Skills externas catalogadas
- [RbxUiStudio — entrada externa](skills/external/rbxui-studio/README.md), por MarkRuiz00. [Repositório original](https://github.com/MarkRuiz00/RbxUiStudio) · [Skill original](https://github.com/MarkRuiz00/RbxUiStudio/blob/main/SKILL.md). O conteúdo upstream é referenciado, não copiado.
- [LihFolk Vault V2 — catálogo externo](skills/external/lihfolk-v2/README.md), por LihFolk. Inclui quatro Skills diretamente relacionadas a UI/UX, uma Skill adjacente e os três agentes disponíveis, todos por links imutáveis para o commit de referência. Nenhum conteúdo upstream é copiado. A entrada documenta a divergência entre o LICENSE e o README upstream.
- [Coleção Luks — 56 Skills externas](skills/external/luks/README.md), com 54 Skills em categorias de Blender/Roblox e duas Skills convertidas de TXT para Markdown. Crédito: [Luks (@lksaura)](https://discord.com/users/1554985376731500676). Permissão de redistribuição confirmada pelo usuário; licença independente não declarada.

Consulte o [índice da biblioteca](skills/README.md).

## Estado e limitações

O catálogo é parcial. Usuários autenticados podem salvar projetos UI no Supabase; edição simultânea por várias pessoas não está disponível. As exportações RBXM/RBXMX exigem revisão de compatibilidade e testes no Roblox Studio; o FBX transporta somente geometria, não componentes UI nem scripts. Consulte [o guia de exportação](docs/rbxmx-export.md).

O preview web não emula SurfaceGui/BillboardGui no mundo, ViewportFrame, profundidade, iluminação, física, câmera ou hit-testing do Roblox Engine. Consulte [arquitetura do editor](docs/visual-editor.md) e [arquitetura geral](docs/architecture.md).

## Stack

Next.js App Router, React, TypeScript, Zod, Tailwind CSS e Vitest.

## Desenvolvimento e verificações

- npm install
- npm run dev
- npm run lint
- npm run typecheck
- npm run test
- npm run validate:skills
- npm run evaluate:skills
- npm run validate:kardec
- npm run evaluate:kardec
- npm run build

## API por domínios

| Namespace | Responsabilidade |
| --- | --- |
| `/api/v0` | Sistema, capacidades, registro de componentes, diretrizes e exportação de UI |
| `/api/v0.5` | Documentação canônica, OpenAPI e exemplos de requisições |
| `/api/v1` | Identidade, perfis, comunidade e operações de conta |
| `/api/v2` | Engine 2D stateless: criar, editar, testar, validar e exportar documentos UI |
| `/api/v2.2` | Engine 3D stateless: conversões, Parts, SurfaceGui e câmera |
| `/api/v2.5` | EditorJogo reservado; status de desenvolvimento, sem execução |
| `/api/v2.7` | Geração 3D reservada; status em breve, sem geração |
| `/api/v3` | Catálogo e comunidade |
| `/api/v3.5` | Assets, autoria, licenças, prévias, downloads, categorias e recursos comunitários de assets |

### Criação por API / LLMs

- `POST /api/v2/ui/create` / `POST /api/v2.5/ui/create`: criam documentos validáveis.
- `POST /api/v2/ui/operations` / `POST /api/v2.5/ui/operations`: editam hierarquia, propriedades, motion, interações, responsividade e, em 3D, Parts e câmera.
- `POST /api/v2/ui/validate` / `POST /api/v2.5/ui/validate`: validam schema e consistência.
- `POST /api/v2/ui/export` / `POST /api/v2.5/ui/export`: exportam documento e pacote Roblox.
- `GET /api/v0.5/docs` oferece contratos, guias e instruções para agentes.

As rotas canônicas seguem os namespaces oficiais; aliases legados foram excluídos sem redirecionamentos. Assets usam `/api/v3.5` e arquivos de Vault usam `/api/v3/vaults`. A API permanece stateless e não executa Luau. A rota render produz representação estruturada, não pixels, e a rota test faz validação estática, não testes em Roblox Studio.

Os contratos OpenAPI versionados ficam em `docs/api/v*.yaml` e são servidos pela documentação da API. O card **Roforge API** reúne os namespaces próprios; a navegação lateral organiza operações por domínio e cada detalhe mostra parâmetros, corpo, autenticação e respostas que o handler declara. A API permanece stateless onde indicado e não executa Luau.

## Segurança e limites

A API versionada é pública e não exige chave Bearer. Os corpos são limitados em streaming, schemas são estritos, filtros e identificadores usam allowlists e as rotas aplicam rate limits. A auditoria faz triagem estática e, quando provisionado, ClamAV/YARA em microVM descartável; binários/ZIPs/imagens continuam bloqueados para instalação ou reutilização; a API de validação/exportação também recusa documentos UI com imagens anexadas até existir scanner isolado e re-encode. O rate limiter em memória exige proxy confiável e não substitui proteção distribuída em produção. Skills externas são conteúdo não confiável.

## Licença

MIT. Consulte LICENSE.

### Fase 4: Game UI Studio
A Engine Game UI oferece Stats Dashboard, Rewards, Inventory, Ability Dashboard, Progression e HUD Builder como interfaces Roblox nativas e editáveis. O modo Testar UI visualiza ações locais de botões: mostrar, ocultar, alternar ou modificar texto sem alterar o documento. A exportação .rbxmx inclui os módulos GameUIController/GameUIConfig; os exemplos não fazem transações nem concedem itens, moeda ou experiência. Consulte docs/visual-editor.md para detalhes.

## Scanner em sandbox

Para ativar o scanner, um operador autorizado instala dependências (`npm install`), executa `npm run security:provision-sandbox` com credenciais Vercel OIDC e configura `ROFORGE_SANDBOX_SNAPSHOT_ID` exclusivamente no backend. O script instala ClamAV, atualiza assinaturas e instala regras YARA em um snapshot confiável. A auditoria usa uma microVM descartável, sem rede e sem executar o arquivo enviado. Se indisponível, tenta um ClamAV privado (`ROFORGE_CLAMAV_HOST`) quando configurado. Sem scanner, há apenas triagem estática inerte, com arquivos binários bloqueados. Consulte `docs/capability-installer.md`. Não existe garantia de detecção absoluta. Proteção de tráfego distribuída/WAF precisa ser configurada na borda.

Os nove modelos da Engine Game UI também incluem Rebirth Panel, Notification System e Loading Screen. São painéis editáveis com prévia de confirmação, notificações demonstrativas e progresso de carregamento ilustrativo, respectivamente. Ações de renascimento, notificações em fila e progresso real precisam de integrações de gameplay/boot separadas; consulte docs/visual-editor.md.

## Editor3D — painéis SurfaceGui espaciais

A Engine Editor3D trabalha com PanelPart, SurfaceGui, escolha de face, câmera orbital, transformações espaciais, Inspector compartilhado e edição direta dos elementos na superfície em perspectiva (arrasto, alças de redimensionamento, snapping, grupos, vetores e vértices) ou no canvas plano. No RBXMX estático, StarterGui mantém a ScreenGui original e Workspace recebe a Part com SurfaceGui nativa; a sincronização no modo Edit requer instalar o plugin local incluído. No modo por script, o servidor cria a Part e o cliente constrói a SurfaceGui sem ScreenGui intermediária. Consulte [o guia da Editor3D](docs/editor3d.md).

### Editor3D multipart

Crie várias Parts com SurfaceGuis e profundidades próprias, redimensione Parts por indicadores espaciais e configure uma câmera de gameplay com Parallax, Tilt, Idle Sway, Click Impulse e Dynamic FOV. A exportação RBXMX suporta interfaces estáticas e totalmente geradas em Luau; consulte docs/editor3d.md.

## Primeira animação R15

O catálogo `/catalogo/assets/animations` inclui **A Person Throwing Something**, animação R15 de arremesso fornecida pelo usuário e atribuída ao [NPCMotion](https://www.npcmotion.com/). O arquivo original `.rbxmx` (709.755 bytes; SHA-256 `c8cb4ac2e2757571f956be8aed23b357b61d9c3a1ae94c8029a4e22ef0560558`) está em `public/assets/files/npcmotion/`, sem processamento dos keyframes. O mesmo asset consta na categoria R15 e pode ser baixado diretamente; a prévia visual é oferecida por link ao [catálogo de origem](https://www.npcmotion.com/free-roblox-animations/a-person-throwing-something-f31bacaf), sem simular uma reprodução local. Créditos e termos do autor são expostos no detalhe. O arquivo contém uma `KeyframeSequence` com 90 keyframes, cerca de 3 s, sem loop, e nenhum `Script`, `LocalScript` ou `ModuleScript`.


Veja [arquitetura dos namespaces](docs/api/engine-2d.md), [Engine 3D](docs/api/engine-3d.md) e [índice de contratos](docs/api/v1.5.yaml).


## Mini MCP Serverless

A integração de agentes MCP usa `POST /api/mcp` (Streamable HTTP stateless): mantém cinco ferramentas de descoberta/execução, Resources e Prompts, além de operações autenticadas para sessões do editor 2D/3D, multi_edit, multi_task, btw, pause_task/resume_task e schedule. O protocolo não mantém sessões em memória; a nova camada live persiste sessões e tarefas sob RLS no Supabase, usando Realtime e pg_cron (sem Vercel Cron). Consulte [guia MCP](docs/mcp-serverless.md) e [MCP live](docs/mcp-live-sessions.md). A rota só fica acessível remotamente após deploy autorizado.

## Banco de dados e autenticação

O Supabase hospeda perfis e projetos de UI por usuário. O editor oferece login Google, salvamento manual e automático (após o primeiro salvamento), lista de projetos e exclusão. Cada documento mantém elementos 2D/3D, motion, câmera e propriedades no schema compartilhado. Os catálogos seguem públicos. Para configurar o OAuth Google e revisar políticas RLS, consulte [Supabase Auth e dados](docs/supabase-auth-and-data.md).


## Roforge Studio (integração Roblox Studio)

Código-fonte em `plugins/roforge-studio/RoforgeStudio.plugin.lua`, documentação em `docs/roforge-studio.md`. O plugin local conecta a sessão Studio ao MCP Roforge para Direct Build 2D/3D, Live Build, Multi Edit e gerenciamento de assets via Open Cloud/OAuth Roblox. A funcionalidade depende de migrações Supabase, credenciais protegidas e um backend HTTPS acessível; o plugin ainda não está publicado na Creator Store. A exportação RBXMX existente permanece disponível como alternativa. Não há alegação de teste end-to-end no Roblox Studio sem uma sessão conectada.

A integração de Selection do Roforge Studio permite leitura da seleção, seleção múltipla de nós gerenciados, edição restrita dos objetos selecionados e opção local de autorização para editar objetos externos. **O uso do Roforge Studio via LLM/MCP no VS Code não exige Rojo.** Rojo é opcional para sincronizar arquivos locais Luau com o Roblox Studio e não deve controlar as mesmas instâncias do Direct/Live Build.

## Motores de conversão UI 2D/3D, estilo e animações

Três motores stateless estão disponíveis pelas rotas de Editor2D v2 e Editor3D v2.2 e pelas capacidades MCP `ui.convert.2d`/`ui.convert.3d`, `ui.style.2d`/`ui.style.3d` e `ui.motion-transfer.2d`/`ui.motion-transfer.3d`. Convertem proporções entre ScreenGui/SurfaceGui, transferem visual sem mover componentes ou portam somente ações motion. Consulte [contratos e limites](docs/roforge-ui-conversions.md). O Script Sync nativo permite editar Luau localmente pelo VS Code; Rojo continua opcional para projetos inteiros em arquivos.

## Editor3D: HUD e painéis no mundo

O Editor3D permite escolher **HUD 3D** (padrão para novo painel) ou **Painel no mundo** e converter a interface inteira ou elementos selecionados nos modos normal, avançado e híbrido. Em HUD, exportação estática e scriptada constroem Parts locais relativas à câmera; SurfaceGuis interativas são montadas no PlayerGui por Adornee. Os elementos podem rotacionar pelo CFrameValue RoforgeHudPose, independentemente da orientação inicial. ViewportFrame não é exigido para SurfaceGuis. O Roforge Studio suporta o mesmo destino em Live Build. [Contratos e limites](docs/editor3d.md).

### Shinju no Doom Vault

O Doom inclui 3501 documentos, imagens e configurações do Shinju. O [registro de importação](vaults/doom/ingest/shinju.json) identifica arquivos, tamanhos, hashes SHA-256 e cobertura por pasta. As bibliotecas de terceiros mantêm a autoria e as licenças de origem. O pacote LihFolk é uma referência, sem redistribuição dos assets.

As notas de arte e animação do **fwjelaa vault** estão sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). As imagens identificadas com `vantaSource` no registro coincidem byte a byte com o acervo Vanta já autorizado.

### Catálogo, perfis e comunidade

O catálogo é uma área única com as abas **Próprias**, **Externas**, **Parceiros** e **Comunidade**. A autoria nos cards abre o perfil correspondente; o avatar e o nome da conta no cabeçalho abrem `/perfil`. A rota canônica é `/perfil/{nome}`, que exibe o perfil e todos os recursos do autor. Não há uma segunda página de autores nem redirecionamento para `/autores`.

Os perfis dos autores externos e parceiros ficam inicialmente vinculados ao owner Supabase confirmado `aymatsu00@gmail.com`. O owner pode designar um admin para cuidar de cada perfil separadamente. Admins sem essa designação não podem editar esses perfis. O Roforge é administrado somente pelos owners e não aceita transferência.

O owner pode permitir, individualmente em cada perfil, que o admin designado transfira o vínculo da conta. Essa permissão não autoriza transferências de contas de usuários comuns nem de outros perfis. O owner também pode transferir qualquer perfil de autor, exceto Roforge. O destino só é aceito quando já existe no Supabase, tem o e-mail confirmado e já entrou no Roforge ao menos uma vez. A autoria e os créditos de catálogo permanecem atribuídos às fontes originais; o perfil não exibe o e-mail da conta.

Indicadores e interações usam uma chave de recurso estável (`ResourceKey`) para reunir comentários, pedidos, avaliações e discussões no contexto de cada item. Estados vazios oferecem ações para participar ou publicar. A aprovação de uma publicação concede o selo Roforge Verified automaticamente; o painel não apresenta opção manual para concedê-lo.

O card **Roforge API** está em `/catalogo/api`. A navegação lateral agrupa endpoints por categoria. Os detalhes usam os contratos OpenAPI para documentar autenticação, parâmetros, corpo, respostas e erros; as rotas existentes continuam funcionais.

A rota `/api/v1/community/profiles/{nome}` serve os perfis públicos. As permissões de moderação, designação de admin e transferência são verificadas no servidor. A tabela de perfis institucionais e seu histórico são protegidos por RLS e acessados com credenciais exclusivas do backend.

Para habilitar perfis institucionais no ambiente Supabase, aplique `supabase/migrations/20261214143114_roforge_institutional_author_profiles.sql`. A migration atribui os autores atualmente catalogados ao owner confirmado indicado e cria o controle individual do admin e da permissão de transferência. Consulte também `docs/supabase-auth-and-data.md`.

### Importação integral Shinju e Lih

Foram incorporados 21.163 arquivos do diretório Shinju, incluindo a biblioteca Lih. O índice lista 23.196 itens do Doom Vault no total. O manifesto ingest/shinju.json registra SHA-256 por arquivo. Autoria e avisos de licença dos pacotes estão incluídos junto ao conteúdo; o acervo não é apresentado como autoral do Roforge. Dois modelos Blender acima do limite de 100 MB do GitHub usam Git LFS.

## Interface e navegação

O cabeçalho global usa uma única linha inclusive no mobile: **ROFORGE | Início · Editor · Catálogo | notificações · perfil**. O Editor concentra os modos 2D/3D, EditorJogo e Geração3D (este último em breve); o menu de perfil concentra desejos, segurança, privacidade e edição de dados. As páginas antigas de Engines e configurações separadas foram removidas após migração dos componentes.

A biblioteca apresenta carrosséis horizontais com **conteúdo real** de Skills, Agents, MCPs, APIs, diretrizes, Vaults, assets e pesquisas de segurança. Cada item é clicável; controles anteriores/próximos, rolagem por toque, teclado e scroll snap permitem percorrer os resultados. Filtros por origem e categoria também são carrosséis selecionáveis com contadores. Páginas de recursos adotam metadados Bento como células autônomas, e botões de download orgânicos (.md/.zip) sem cards adicionais ao redor. A linguagem visual evita sobreposição de elementos e ornamentação redundante.

Os recortes orgânicos utilizam `border-shape: polygon(round …)` como aprimoramento progressivo no Chromium, com `border-radius` como fallback. Referências técnicas: [MDN — border-shape](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/border-shape) e [Chrome — non-rectangular shapes](https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/element-shape).


### Edição gráfica nativa-primeiro (Editor2D)

O inspetor gráfico permite aplicar contornos sólidos, tracejados e pontilhados sem editar a hierarquia Roblox. O compilador converte sólidos em `UIStroke`, padrões em segmentos responsivos de `Frame` com Luau e estilos vetoriais em PNG apenas onde já é necessária rasterização. `UIShadow` e `UIBlur` são modificadores nativos acessíveis pelo editor; `UIBlur` depende do beta do Roblox Studio (dezembro/2026). A API v2 oferece `setGraphicStroke`/`removeGraphicStroke`. Consulte [o contrato visual e as limitações de cantos arredondados](docs/visual-editor.md).


O pipeline gráfico foi ampliado para múltiplos preenchimentos e filtros, gradientes lineares nativos, texturas de efeitos não nativos sem rasterização dos botões, máscaras e formas vetoriais compostas. As operações `setGraphicAppearance`, `removeGraphicAppearance` e `booleanVector` aproveitam a API v2/v2.2 e o MCP existentes; não exigem rotas adicionais. Alguns modos de mesclagem e máscaras demandam importação da textura auxiliar e validação no Roblox Studio.


O editor também inclui máscaras vetoriais editáveis (âncoras arrastáveis, coordenadas por teclado e contornos internos) e máscaras baseadas no canal alfa de PNGs importados. O renderizador de efeitos preserva a proporção e a transparência do objeto e disponibiliza o `assets-manifest.json` para associação no Studio. Esses recortes são da camada de efeito, não uma máscara universal dos descendentes Roblox. A API v2/v2.2 e o MCP mantêm exatamente as operações existentes; detalhes em [motor visual](docs/visual-editor.md).

## Agente de voz Gemini Live

O robô flutuante do Roforge oferece **conversa exclusivamente por áudio**, sem painel de chat, campo de texto nem transcrições. A identidade visual deriva da cabeça retangular azul-acinzentada e antena do componente `RobotHeadAvatar` do Obra-Engep; a animação SVG é independente de pacotes externos. O pipeline de sessão e captura de áudio tem como referência o N-simple. Clique no robô para iniciar/encerrar; durante a sessão, use o botão adjacente para silenciar o microfone.

A API de emissão de token é `POST /api/v1/voice/live-token`, roteada pelo dispatcher único existente e restrita a usuário autenticado com Supabase, mesmo Origin e variável privada `GEMINI_API_KEY`. O navegador recebe apenas um token Gemini efêmero, nunca a chave permanente. O modelo é `gemini-4-live`, a voz padrão é `Puck`. A integração reutiliza as operações validadas pela Engine (inspeção, adição de nós, propriedades, animações, undo e salvamento) e pesquisa de catálogos. Editores não disponíveis não são simulados.

Consulte [Gemini Live — arquitetura, permissões e testes](docs/gemini-live.md). O serviço depende de credencial Google configurada e de acesso real ao modelo; nenhuma sessão de áudio está operacional sem essas condições. O processamento de áudio por Google é iniciado apenas com ação explícita do usuário.
