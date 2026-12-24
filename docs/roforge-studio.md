# Roforge Studio — integração direta com Roblox Studio

Nome oficial do plugin: **Roforge Studio**. Esta implementação é complementar ao MCP oficial Roblox Studio e não substitui as exportações RBXMX e Luau existentes.

## Operação

O cliente MCP autenticado pelo Supabase chama as ferramentas studio_*. O backend grava os comandos no Postgres. O plugin Roforge Studio, instalado localmente no Roblox Studio, faz polling HTTPS de /api/studio e aplica as operações ao DataModel. O plugin responde com ACK para cada comando. A implantação da API é requisito, não consequência do commit.

### Pareamento

1. Instale o arquivo fonte plugins/roforge-studio/RoforgeStudio.plugin.lua como um Local Plugin do Roblox Studio.
2. O plugin usa https://roforge.vercel.app por padrão ou a origem salva anteriormente na configuração local.
3. Entre no Roforge e vincule previamente a mesma conta Roblox por OAuth. Deixe a aba aberta.
4. Clique em **Conectar conta Roforge** no Studio. Volte à aba, confira se os oito caracteres coincidem e confirme. Não digite nada. Ignore pedidos inesperados. A solicitação expira em dez minutos. O ID informado pelo Studio só direciona o aviso. A API verifica o vínculo OAuth novamente antes de aprovar. O navegador mantém sua própria sessão. Se o Realtime falhar, voltar à aba consulta os pedidos pendentes.
5. Consulte studio_sessions para identificar a sessão, use studio_build para uma construção direta e studio_multi_edit para alterações incrementais.

### Ferramentas MCP

| Ferramenta | Entrada principal | Resultado |
| --- | --- | --- |
| studio_pair | {} | Código temporário para pareamento |
| studio_sessions | {} | Sessões e último heartbeat |
| studio_build | session_id, documentId, document, requestId? | Comando de construção 2D/3D na fila |
| studio_live_build | Mesmo contrato de studio_build | Construção e posteriores diffs via studio_multi_edit |
| studio_multi_edit | session_id, documentId, operations, requestId? | Comando patch (até 100 alterações) |
| studio_bind_asset | session_id, documentId, nodeId, property, assetId, partId? | Vinculação de asset já publicado |
| studio_command_status | command_id | Status, conclusão e erros |
| studio_disconnect | session_id | Revogação da sessão |

documentId e session_id são UUID. O requestId opcional permite a deduplicação de retries. A aplicação de comandos é serializada por sessão. Os documentos 2D usam ScreenGui em StarterGui. No destino world, os documentos espaciais criam Parts em Workspace e SurfaceGuis interativas em StarterGui/PlayerGui via Adornee. No destino hud, o Live Build cria um rig marcado de Parts de edição e instala um LocalScript confiável que posiciona as Parts por cliente perante a câmera, mantendo as SurfaceGuis no PlayerGui; o exportador RBXMX cria essas Parts localmente. Somente os objetos marcados com o mesmo RoforgeDocumentId são substituídos no Direct Build.

O plugin reconhece operações addNode, removeNode, renameNode, setProperty, removeProperty e moveNode. Outros aspectos avançados dos motores 2D/3D permanecem no fluxo tradicional de exportação. O EditorJogo v2.5 e a Geração3D v2.7 preservam sua disponibilidade atual.

### Segurança e limites

Pareamento gera hash de código temporário; o servidor mantém somente hash de token opaco; regras RLS isolam contas. A API de ponte exige chave secreta Supabase no servidor, nunca no plugin. Nenhum script Lua recebido da LLM é executado; propriedades Source, Parent e Archivable são bloqueadas. O plugin instala somente classes de UI previamente permitidas e usa atributos RoforgeId para identificar objetos.

Imagens embutidas no documento UI devem ser publicadas primeiro. O backend integra OAuth Roblox e publicação por Open Cloud; o plugin recebe somente as referências após aprovação. A conta e os privilégios de publicação permanecem controlados pelo Roblox.

O código não equivale a teste de execução dentro do Roblox Studio: o teste definitivo requer uma sessão de Studio, conexão HTTPS e migração do banco já aplicada. Não há validação visual pixel a pixel, sincronização dos scripts em Luau, nem importação nativa de GLB/FBX nesta versão.

Configuração da API: SUPABASE_SECRET_KEY (ou SUPABASE_SERVICE_ROLE_KEY) no backend; acesso do plugin ao endpoint HTTPS /api/studio. Migração necessária: supabase/migrations/20261214010000_roforge_studio_bridge.sql.

## Roblox OAuth, publicação e vinculação automática

As ferramentas MCP studio_asset_connect, studio_asset_account, studio_asset_publish, studio_asset_status e studio_asset_disconnect gerenciam a conta Roblox vinculada. studio_asset_connect devolve um link de consentimento OAuth (scopes openid, asset:read, asset:write), que autoriza o backend a publicar em nome do usuário. Tokens são cifrados por AES-256-GCM no banco, com renovação automática; nunca entregues à LLM ou ao plugin.

studio_asset_publish recebe asset_type, mime_type, filename, name, base64, description opcional e bindings opcionais. Cada binding informa session_id, documentId, nodeId, property e partId opcional. Para arquivos maiores, POST /api/studio/assets recebe multipart/form-data (campos metadata JSON e file binário) com Bearer Supabase, até 20 MB. GET /api/studio/assets?id=UUID acompanha o resultado.

O resolver deduplica por SHA-256 do arquivo, usuário Roblox e tipo. A API de upload retorna uma operação assíncrona; o plugin provoca as consultas de progresso por meio do polling. Quando o asset é aprovado, o backend enfileira automaticamente os comandos de vínculo dos Asset IDs nas instâncias indicadas. Assets rejeitados pela moderação não são vinculados. Para custos, as solicitações enviam expectedPrice=0, impedindo cobranças positivas não autorizadas. Uploads são limitados por usuário e formato.

Configuração necessária: ROBLOX_OAUTH_CLIENT_ID, ROBLOX_OAUTH_CLIENT_SECRET, ROBLOX_OAUTH_ENCRYPTION_KEY (32 bytes hexadecimais, isto é, 64 dígitos) e ROFORGE_PUBLIC_ORIGIN (origem HTTPS com callback /api/studio/roblox/callback registrado no Roblox). Migrações adicionais: 20261214011000_roforge_studio_roblox_assets.sql e 20261214012000_roforge_studio_asset_moderation.sql.

A publicação depende da ativação destas configurações e das restrições do Roblox; não equivale a conexão OAuth já realizada. A segurança do arquivo não é comprovada somente por assinatura/MIME. Os assets mantêm a titularidade e as permissões definidas pelo Roblox.

Uploads de Image solicitam assetPrivacy=restricted quando o Roblox suporta essa opção. Para outros tipos, a política de privacidade segue a configuração e as restrições da plataforma; não se promete visibilidade exclusivamente privada para tipos que não aceitam override.

## Multi Task e controles individuais

studio_multi_task enfileira de 2 a 8 tarefas com kind=build/patch na mesma sessão Studio. Cada tarefa retorna ID e status próprios, e o plugin executa sequencialmente no DataModel para evitar conflito de escrita. studio_pause_command, studio_resume_command e studio_cancel_command alteram somente um comando queued ou paused; tarefas running não são interrompidas no meio de um lote, e a ferramenta retorna RUNNING_NOT_INTERRUPTIBLE. studio_command_status consulta cada entrega. Migração adicional: 20261214013000_roforge_studio_command_controls.sql.

## Inserção direta de assets

studio_insert_asset recebe session_id, assetId, assetType (Sound ou Animation), target, name opcional e requestId opcional. O plugin cria instâncias com IDs existentes e a operação finaliza após ACK. Modelos devem ser inseridos pelo Creator Store do Studio. A ponte não carrega modelos remotos por InsertService. A publicação de modelos autorizados pelo conector OAuth permanece disponível conforme as regras do Open Cloud. Migração adicional: 20261214014000_roforge_studio_insert_assets.sql.

## Seleção nativa do Roblox Studio

A integração utiliza `Selection:Get()`, `Selection:Set()` e `Selection.SelectionChanged` do Roblox Studio. Enquanto o Live Build estiver ativo, o plugin envia ao backend metadados compactos dos primeiros 50 objetos selecionados (nome, classe, caminho, identificador Roforge, e revisão UUID); não envia o código-fonte de scripts. A seleção é específica da sessão, com estado temporário em `studio_selection_snapshots`, gravado somente pela ponte autenticada. A ferramenta `studio_get_selection` retorna `stale=true` quando a amostra estiver desatualizada.

`studio_select` seleciona 1 a 50 objetos administrados pelo Roforge por `documentId`, `nodeId`, `partId?`. Também seleciona automaticamente a raiz em Direct Build e o novo objeto em adições/importações. `studio_edit_selection` aplica até 20 propriedades permitidas a no máximo 50 objetos **atualmente selecionados**. A revisão `revision` obtida em `studio_get_selection` é obrigatória e deve coincidir com a seleção no momento da execução para evitar edições depois de mudanças manuais.

Por padrão, o plugin **bloqueia edição de objetos externos ao Roforge**; a pessoa pode ativar temporariamente o botão local "Seleção externa: Permitida", assumindo que a seleção é intencional. A habilitação também permite enviar os metadados dos objetos externos selecionados. O código fonte, propriedades Parent/Source e a execução de scripts permanecem proibidos. O comando não permite remoção ou execução arbitrária nos objetos externos. Edições do Studio respeitam a gravação pelo ChangeHistoryService para Ctrl+Z quando o Studio habilita gravação. Migração: `20261214015000_roforge_studio_selection.sql`.

## VS Code, LLM e Rojo

**Rojo não é pré-requisito para executar o Roforge Studio com uma LLM no VS Code.** O cliente de IA/VS Code fala com o MCP hospedado do Roforge; a ponte MCP/API envia comandos HTTPS ao plugin, que continua executando no Roblox Studio (aberto na mesma máquina ou outra estação com sessão conectada). O VS Code não executa plugins Roblox diretamente.

**Rojo é opcional e atende outra finalidade:** ao programar scripts do jogo em arquivos locais no VS Code e querer que sejam sincronizados com as instâncias correspondentes no Roblox Studio, use Rojo v7 (extensão VS Code ou CLI para o servidor e o plugin Rojo no Studio). Essa sincronização é independente da ponte de comandos do Roforge, e o projeto/arquivo `*.project.json` deve mapear apenas scripts que o desenvolvedor quer que o Rojo controle. Evite apontar o Rojo para objetos construídos dinamicamente pelo Roforge Studio: duas ferramentas sobrescrevendo as mesmas instâncias causariam conflitos. Não é necessário instalar Rojo para conversar com LLM, usar MCP, fazer Direct Build/Live Build ou publicar assets.

Documentação oficial: https://rojo.space/docs/v7/getting-started/installation/ e https://rojo.space/docs/v7/sync-details/; Roblox Selection: https://create.roblox.com/docs/reference/engine/classes/Selection.

### Sincronização de scripts sem Rojo (opção nativa Roblox)

O Roblox Studio oferece **Sincronização de Script** nativa e bidirecional com editores externos. Para programar Luau no VS Code sem gerenciar um projeto inteiro via Rojo, selecione uma pasta no Explorer do Studio e escolha `Sincronização de Script > Sincronizar com Diretório...`; abra o diretório no VS Code. Alterações de arquivos Luau são sincronizadas com os Scripts/LocalScripts/ModuleScripts da experiência. É uma alternativa oficial ao Rojo para quem precisa sincronizar **somente scripts**. Se o objetivo for usar exclusivamente a LLM + Roforge Studio, não é necessário usar nem Rojo nem Sincronização de Script.

Ao usar Rojo ou Script Sync junto com Roforge Studio, mantenha cada recurso sob **um único dono de sincronização**; não sincronize as mesmas instâncias entre ferramentas concorrentes. Fontes oficiais: https://create.roblox.com/docs/scripting/sync e https://rojo.space/docs/v7/ .

## Motores de conversão e portabilidade de Motion

A LLM pode transformar documentos pelo MCP (`ui.convert.*`, `ui.style.*`, `ui.motion-transfer.*`), conferir o documento produzido e encaminhá-lo ao plugin Roforge Studio com `studio_build`. As transformações não alteram uma sessão Studio sem uma chamada de construção explícita. [Documentação de conversões](roforge-ui-conversions.md).

## Destino HUD 3D e painel no mundo

`spatialTarget: "hud" | "world"` controla o local onde a geometria 3D aparece. `hudDistance` controla a distância do HUD à câmera (2–60 studs). No HUD, a orientação inicial frontal é configurável, mas o movimento individual é livre: cada Part possui `RoforgeHudPose` (CFrameValue) para TweenService animar o ângulo local sem travar a orientação. O sistema não altera CameraType nem depende de ViewportFrame. HUD normal usa uma Part; avançado várias; híbrido preserva a ScreenGui 2D e cria apenas os elementos selecionados em 3D.

Os controles renderizados por SurfaceGui devem estar em PlayerGui e referenciar uma Part com `Adornee`. Um ViewportFrame não suporta GuiObjects aninhados; é opcional para modelos 3D. A opção de destino aparece no Editor3D e é respeitada em `studio_build`, nos exports estático/scriptado e nas conversões. No Studio, o plugin instala um LocalScript gerado de fonte local confiável, não executa Luau remoto fornecido por LLM. Os rigs de HUD precisam de validação de animações e input em sessão real de Roblox Studio.

## Limites da versão 1.1 do plugin

O Live Build precisa ser iniciado explicitamente. Por padrão, apenas a seleção gerenciada é enviada. Alterações locais compatíveis são sincronizadas com o projeto salvo, respeitando a revisão. Edições externas à seleção gerenciada exigem permissão no painel. Motion, regras responsivas e interações do editor web ainda precisam de validação no Studio. O template HUD local desabilitado acompanha o Script raiz e é clonado para o projeto quando necessário. Consulte `plugins/roforge-studio/README.md` para a montagem.



### Conectar o Studio

No painel Roforge Studio, clique em **Conectar conta Roforge**. Entre com Google no navegador se necessário, confira o código de comparação exibido no Studio e autorize. O plugin recebe a confirmação automaticamente e mostra a conta vinculada. **Desconectar conta** revoga a sessão no servidor.

O painel não exibe campos de endereço ou autorização. A solicitação expira em dez minutos. O código de comparação não precisa ser digitado. O acesso HTTP ao domínio precisa ser autorizado no Studio. Configure `ROFORGE_PUBLIC_ORIGIN` com a origem HTTPS do servidor.

**Gerenciar OAuth Roblox** abre a página de plugins para vincular a conta Roblox. A conta Roforge e a autorização Roblox são independentes. A publicação de modelos usa OAuth Roblox e respeita a moderação e as permissões da plataforma. Insira modelos publicados pelo inventário ou Importer do Studio.

`studio_doom_design` gera um documento editável a partir da receita Dark Minimal FPS do Doom. Envie o documento retornado a `studio_live_build` com um UUID novo para salvar e sincronizar o projeto.

## Contorno gráfico do Editor2D

O Live Build cria UIStroke de borda para contornos sólidos, incluindo UIGradient
filho quando configurado. O dimensionamento proporcional utiliza ScaledSize quando
disponível. Contornos tracejados e pontilhados exigem o pacote RBXMX com seu
controlador procedural. Elementos UIStroke adicionados manualmente têm prioridade.

No plugin, os comandos de responsividade automática e tamanho fixo atuam somente
na seleção. Os demais elementos permanecem com suas configurações.
