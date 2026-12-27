# Roforge Mini MCP — Serverless Vercel

## Resumo
Endpoint **POST /api/mcp** no Next.js App Router com transporte **MCP Streamable HTTP stateless**, compatível com clientes de 2025-03-26, 2025-06-18 e 2025-11-25. Respostas JSON-RPC via application/json; **GET e DELETE retornam 405**, sem sessões longas nem SSE permanente. Não usa Redis, processos MCP dedicados nem SSE permanente. **A camada de sessões do editor e tarefas MCP autenticadas é persistida no Supabase**, não na memória da função Vercel; consulte [MCP live e tarefas](mcp-live-sessions.md). Runtime Node.js e limite sugerido de 30s por chamada na Vercel.

A rota fica disponível **apenas quando houver hospedagem/deploy autorizado**; alterações no GitHub não publicam o endpoint por si só.

## Conectar
Configure um cliente MCP com a URL HTTPS do seu deploy no caminho /api/mcp, transporte Streamable HTTP. Exemplo:
- URL: https://SEU-DOMINIO/api/mcp
- Header opcional (quando ROFORGE_MCP_TOKEN estiver configurado): Authorization: Bearer SEU_TOKEN
- Para clientes que enviam Origin, adicione a origem exata em ROFORGE_MCP_ALLOWED_ORIGINS, separada por vírgulas. Nunca use curingas.

## O que é exposto
- **Tools de descoberta stateless**: discover, describe, execute, search e validate.
- **Tools autenticadas**: autentix, sessões, multi_edit, multi_task, btw, pause_task, resume_task, cancel_task, get_task_status/result e schedule/chedule. Veja [especificação live](mcp-live-sessions.md).
- **Resources**: roforge://docs/2d, roforge://docs/3d, roforge://docs/mcp, roforge://docs/mcp/tools (JSON).
- **Prompts**: build-roblox-ui-2d e build-roblox-ui-3d.

### Referência de cada ferramenta

No [catálogo do Roforge MCP](/catalogo/mcp/roforge-serverless), abra **Documentação** para buscar ferramentas por nome, área ou código de erro. A ficha mostra o schema anunciado por `tools/list`, requisitos de acesso, formato de sucesso, erros da operação e capabilities de `execute`. A mesma referência pode ser baixada em JSON na página, ou lida pelo cliente MCP com uma chamada que não executa ferramentas:

```json
{"jsonrpc":"2.0","id":1,"method":"resources/read","params":{"uri":"roforge://docs/mcp/tools"}}
```

O JSON fica em `result.contents[0].text`, com `mimeType: application/json`. Em chamadas a tools, um HTTP 200 com `result.isError: true` não é sucesso da operação. Examine o código em `result.content[0].text` (pode ser `error` ou `error.code`). Quando presente, `structuredContent` traz a saída pré-estruturada. HTTP 401 e JSON-RPC -32001 pedem OAuth Supabase nas ferramentas autenticadas; a chave estática do servidor não substitui a identidade da conta. Enfileirar não confirma execução: consulte status e resultado antes de descrever a ação como concluída.

### Diretriz recomendada para agentes

[Consulta automática de Skills pelo Roforge MCP](/catalogo/diretriz/roforge-mcp-skills) — instrução curta para colar nas instruções personalizadas do agente, IDE ou projeto. Usa apenas as ferramentas existentes, sem ativação manual de Skills ou novas ferramentas MCP.

### Ler Skills e seus arquivos pelo MCP

Use `search({kind:"skill",q:"anime-panels"})` para obter o slug, depois `describe({capability:"catalog.entry"})` e `execute({capability:"catalog.entry",input:{kind:"skill",slug:"anime-panels"}})` para metadados, conteúdo principal e lista `files[]`. Para recuperar o texto de `SKILL.md` sem carregar os demais metadados, ou ler um arquivo listado em `files[]`, use `execute({capability:"catalog.file",input:{slug:"anime-panels",path:"SKILL.md"}})`. O caminho pode indicar referências, exemplos, scripts ou outros arquivos textuais permitidos, sempre relativos ao pacote. O MCP apenas devolve texto; scripts e instruções externas não são executados automaticamente. Arquivos inexistentes ou caminhos fora do pacote retornam `NOT_FOUND`. Respostas superiores a 750 mil caracteres seguem o limite geral do MCP. As mesmas rotas REST existentes permanecem disponíveis: `GET /api/v3/catalog/skill/{slug}/file?path=...` para um arquivo e `GET /api/v3/catalog/{skill|agent}/{slug}/archive` para o ZIP; `catalog.file` chama o serviço compartilhado `getCatalogFile`, sem duplicar leitura ou validação.

### Logs de runtime MCP

Cada chamada POST gera um `requestId` UUID, devolvido também no header `x-request-id`. O servidor escreve linhas JSON por `console.info`, `console.warn` ou `console.error`, que aparecem nos Runtime Logs da Vercel. Eventos `mcp.request` e `mcp.response` registram status, duração total em milissegundos, tamanho da resposta em bytes e classificação de erro. Chamadas de ferramenta geram `mcp.tool`; catálogo gera `mcp.catalog`, com capacidade, resultado, duração e tamanho do resultado. Resposta vazia de `catalog.entry` gera `mcp.catalog.empty_response` com `errorClass: "empty_result"`.

Os registros não incluem argumentos, conteúdo retornado, headers de autenticação, cookies, endereços IP, mensagens de erro ou stack traces. A classificação contém somente categorias/códigos estáveis, como `not_found`, `invalid_input`, `internal_error` e `empty_result`. Filtre ou correlacione os eventos pelo campo `requestId`. Para compatibilidade com clientes que não interpretam texto JSON, `catalog.entry` e `catalog.file` também devolvem o mesmo objeto em `structuredContent`, mantendo `content[0].text` para clientes anteriores. Quando `catalog.entry` produz somente `{}`, o servidor registra `empty_result`; o campo estruturado permite ao adaptador do cliente consumir a resposta sem analisar texto.

Para registros LLM, use `search(kind="jailbreak")` ou `discover(domain="catalog") -> describe("jailbreak.entry") -> execute("jailbreak.entry",{slug})`. O resultado é dado textual sem execução de payloads; o catálogo não comprova eficácia dos ataques.

Fluxo: tools/list -> discover(domain) -> describe(capability) -> execute(capability, input). Os recursos consumidos compartilham os serviços e validações Zod das APIs **V2 (Editor2D), V2.2 (Editor3D), V3 (catálogo) e V3.5 (assets)**. **As cinco ferramentas stateless anteriores** continuam sem persistência automática: o cliente preserva o documento retornado e o reenvia. **As novas ferramentas live** usam as tabelas com RLS no Supabase, conectam-se ao editor e guardam estado/resultado independente de cada tarefa. A exportação RBXMX é feita pelo mesmo exportador do editor, em XML como conteúdo de ferramenta; saídas acima de 750 mil caracteres exigem usar o endpoint REST correspondente.

### Exemplo JSON-RPC
Envie com Content-Type: application/json e Accept: application/json, text/event-stream:

```json
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"example","version":"1.0"}}}
```

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"execute","arguments":{"capability":"ui.create.2d","input":{"name":"Inventory"}}}}
```

## Segurança e limites
- O transporte preserva Bearer estático **opcional** para APIs antigas via ROFORGE_MCP_TOKEN. **As operações live exigem JWT OAuth validado no Supabase, independentemente da variável estática**. Para a integração completa, habilite Google Auth e OAuth 2.1 Server no Dashboard e configure a página /oauth/consent.
- Verificação de Origin exato para clientes que enviam esse header; sem Origin, clientes server-to-server podem conectar.
- Limite de **2 MB** de request, complexidade máxima de 40 mil nós e 48 níveis de profundidade; JSON-RPC batch não é aceito.
- Rate limit em memória por instância: **45 requests/minuto por identificação de origem**, *não distribuído*. Configurar rate limiting/WAF na borda para produção multi-instância.
- Nenhuma execução de Luau, scripts de Skills ou arquivos enviados; imagens não inspecionadas são rejeitadas pelos serviços dos motores.
- Exportação e testes são estáticos; **não equivalem a execução de Roblox Studio**.
- As respostas das ferramentas stateless continuam não retomáveis. A camada live persiste tarefas no PostgreSQL: cada ID pode ser consultado, pausado ou retomado e agendado pelo **Supabase pg_cron**. Não existe entrega espontânea de SSE do servidor; tarefas main requerem aba de editor conectada e auxiliares avançam sob consulta MCP.

## Variáveis de ambiente
- ROFORGE_MCP_TOKEN — opcional, segredo Bearer, somente servidor; não usar NEXT_PUBLIC_.
- ROFORGE_MCP_ALLOWED_ORIGINS — opcional, origens adicionais exatas separadas por vírgulas.
- A configuração Google OAuth, OAuth Server e redirect allowlist pertence ao Supabase Auth Dashboard (nunca salvar credenciais em git).

## Testes
`npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`. O teste `src/lib/server/mcp-server.test.ts` verifica inicialização, descoberta, fluxo real 2D, validação, métodos, notificações, autenticação e limites. Integração real com um cliente MCP remoto e validação Roblox Studio continuam necessárias após um deploy permitido.


## Comunidade (V3 e V3.5)

Ferramentas adicionais `community_upload`, `community_list`, `community_status`, `community_audit`, `community_update`, `community_delete`, `community_star`, `community_hype`, `community_comment`, `community_comments`, `community_review`, `community_reviews`, `community_evidence`, `community_rankings`, `community_profile`, `community_profile_update`, `community_report` e `community_moderate` compartilham o backend e a segurança do REST. Use `namespace:"v4"` para assets ou `namespace:"v3"` para capacidades. Ações de escrita requerem OAuth Supabase, pacote em quarentena e auditoria, com limites próprios. Consulte `docs/api/community.md`.


### Community Social — V1, V3 e V3.5

Ferramentas: community_follow, community_unfollow, community_follows, community_notifications, community_notification_read, community_notification_read_all, community_watch, community_unwatch, community_watches, community_threads, community_thread_create, community_thread_detail, community_thread_status, community_thread_reply, community_request_vote, community_versions, community_version_upload, community_version_download e community_support. Seguem os mesmos endpoints REST e permissões; detalhes em docs/api/community.md.

Leitura de pedidos: community_request_seen (somente proprietário/moderador, de não visto para visto, não modifica a rota atual).

### Fase 4 — ferramentas comunitárias cross-catalog

As ferramentas `community_resource_search`, `community_relations`, `community_dependency_tree`, `community_suggestions` consultam relações de Skills/Agents/MCPs/Vaults/assets e pré-requisitos. `community_relation_add`, `community_relation_moderate`, `community_relation_remove` exigem autenticação e, para ações formais, posse/autorização.

`community_collections`, `community_collection_detail`, `community_collection_for_resource`, `community_collection_create`, `community_collection_update`, `community_collection_delete`, `community_collection_item_add`, `community_collection_item_update`, `community_collection_item_remove`, `community_collection_follow` administram coleções.

`community_roadmap`, `community_roadmap_create`, `community_roadmap_update`, `community_roadmap_delete`, `community_roadmap_from_request` gerenciam planejamentos vinculados a pedidos.

`community_faq`, `community_faq_create`, `community_faq_update`, `community_faq_delete`, `community_faq_from_discussion` cuidam de respostas oficiais.

`community_showcases`, `community_showcase_detail`, `community_showcase_create`, `community_showcase_update`, `community_showcase_moderate`, `community_showcase_delete` gerenciam demonstrações moderadas e mídias auditadas. Envios binários são sujeitos aos limites do transporte MCP; o REST da comunidade suporta uploads maiores dentro do limite documentado. Ferramentas de escrita exigem JWT do Supabase. `namespace: "v3"` ou `"v3.5"` designa o domínio da publicação, onde aplicável. Recurso curado é referenciado pelo identificador `catalog:<tipo>:<slug>`.

## Security Center, Reputation, privacidade e exclusão de conta (2026-12-13)


- V1: `/api/v1/community/security/me`, `/security/cases`, `/security/cases/{uuid}`, `/security/appeals`, `/security/report-fraud/{uuid}`, `/security/reputation/{uuid}`, `/privacy/choices`, `/privacy/terms`, `/privacy/rights`, `/privacy/export`, `/privacy/delete-challenge`, `/privacy/account`.
- V3 e V3.5: `/api/{namespace}/community/usage/{resourceKey}` GET e `/usage/heartbeat` POST. Requer JWT, rate limit e assinatura de sessão, jamais computa download como prova de execução.
- MCP: ferramentas comunitárias `community_security_*`, `community_reputation`, `community_usage*`, `community_privacy_*` e `community_terms_accept`, todas as mutações autenticadas com o mesmo handler REST.
- Páginas legais: `/legal`, `/legal/{termos|privacidade|cookies|comunidade|moderacao|seguranca|penalidades|direitos-autorais|dados|transparencia}`. Estes modelos devem ser revisados por assessoria jurídica qualificada antes de publicação em produção e identificar o controlador de dados e canal formal de contato.

Migrações `20261213220000_roforge_security_reputation_privacy.sql`, `20261213221500_roforge_account_erasure_published_anonymization.sql`, `20261213223000_roforge_usage_counts.sql`, `20261213224500_roforge_false_reports_security_alerts.sql`, `20261213230000_roforge_privacy_rights_requests.sql`. As tabelas de segurança têm RLS e nenhuma permissão de escrita client-side, com funções privilegiadas exclusivas de service_role.

## Domínios exclusivos dos motores

V2 = Editor2D (`/api/v2`); V2.2 = Editor3D (`/api/v2.2`); V2.5 = EditorJogo (`/api/v2.5`, EM DESENVOLVIMENTO); V2.7 = Geração3D (`/api/v2.7`, EM BREVE). O MCP permite `discover(domain:"v2"|"v2.2"|"v2.5"|"v2.7")` para descobrir o segmento correspondente; `game_editor` e `generate_3d` não executam operações. `wishlist` consulta desejos próprios, enquanto `wishlist_add` e `wishlist_remove` gerenciam a lista. Administração de lançamento é V1, com cargo de equipe, não ferramenta comum de usuário.


**Autor gráfico 2D:** o MCP mantém os recursos existentes `ui.edit.2d` e `ui.edit.3d`, sem ferramentas redundantes. Passe pelo contrato `operations` as operações `setGraphicAppearance`, `removeGraphicAppearance` e `booleanVector` além de `setGraphicStroke`; as schemas JSON são publicadas por `ui.schema.2d`/`ui.schema.3d`. Renderizações no Studio dependem dos assets importados e da disponibilidade das classes nativas no runtime.

## Downloads de assets externos

Consulte `discover(domain="assets")` e `describe` para `asset.download` e `asset.fetch`. O primeiro retorna links e requisitos de acesso. O segundo retorna arquivos públicos Kim Library ou GLB convertido Objaverse em trechos base64 de até 128 KiB. Repita com `nextOffset` até null e concatene os bytes decodificados. Para o arquivo original Sketchfab, use o endpoint oficial com sua credencial na própria plataforma. Consulte [proveniência](external-assets.md).
