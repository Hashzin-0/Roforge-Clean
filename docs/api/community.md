# Comunidade Roforge — contribuições e validação

## Visão geral

Rotas: \`/catalogo/comunidade\` (ranking), \`/catalogo/comunidade/enviar\` (envio), \`/catalogo/comunidade/[id]\` (detalhes, comentários e avaliação) e \`/perfil/[username]\` (perfil de autor). A navegação do catálogo inclui Comunidade.

Conteúdo pode ser Skill, Agent, MCP, API, diretriz, Vault, template, script ou asset. O domínio REST é **V3 para todas as categorias exceto assets** e **V3.5 exclusivamente para assets**. As ações são simétricas nos dois namespaces.

## Endpoints REST

| Método | V3 / V3.5 (prefixo: \`/api/{v3,v3.5}/community\`) | Operação |
| --- | --- | --- |
| GET/POST | \`/submissions\` | Listar públicas / enviar novo pacote |
| GET/PATCH/DELETE | \`/submissions/{id}\` | Consultar / editar / excluir |
| GET | \`/submissions/{id}/audit\` | Auditoria privada (autor ou moderador) |
| GET | \`/submissions/{id}/files?path=...\` | URL assinada de download |
| GET | \`/mine\` | Submissões próprias, incluindo quarentena |
| GET | \`/rankings\` | Ranking Hype |
| PUT/DELETE | \`/reactions\` | Estrela e Hype, uma reação de cada tipo por usuário |
| GET/POST | \`/comments/{id}\`, \`/comments\` | Comentários |
| GET/POST | \`/reviews/{id}\`, \`/reviews\` | Avaliações verificadas / envio com duas evidências |
| GET | \`/review-evidence/{id}?stage=before|after\` | URL temporária de evidência |
| POST | \`/reports\` | Denúncia |
| POST | \`/moderation\` | Aprovar/reprovar submissão ou avaliação (somente admin) |

Perfil: \`GET /api/v1/community/profiles/{username}\`, \`GET/PATCH /api/v1/community/profiles/me\`.

Escritas exigem \`Authorization: Bearer <JWT Supabase>\` (Google OAuth) e validação \`auth.getUser\` no servidor. A credencial de servidor \`SUPABASE_SECRET_KEY\` (preferível) ou \`SUPABASE_SERVICE_ROLE_KEY\` deve existir **exclusivamente no servidor**. Sem ela, o módulo retorna HTTP 503 em vez de permitir gravações inseguras. A migração SQL é \`supabase/migrations/20261213173000_roforge_community.sql\`. Bucket privado: \`roforge-community-private\`.

## Quarentena e antivírus

Todas as submissões chamam o motor existente \`auditCapabilityWithAntivirus\`. Se houver achado bloqueante, a submissão recebe estado \`blocked\` e os arquivos não são armazenados. Arquivos estáticos sem indicadores críticos só são publicados automaticamente quando **o scanner ClamAV/YARA está configurado e concluiu com estado clean**, e a análise estática retornou \`no-static-indicators\`. Falha, scanner ausente ou achados de revisão mantêm o pacote privado em \`review\`. A equipe pode moderar manualmente, mas não pode aprovar status \`blocked\`. Pacotes não são executados e downloads públicos usam links assinados de 60 segundos.

Uploads do formulário limitam o tamanho individual a 1 MB; o scanner existente aplica limite total de 1,5 MB e demais limites próprios. Binários continuam restritos pela auditoria de pacotes. Arquivos maiores exigirão fluxo de upload em partes, scanner isolado e validação adicional; **não** é permitido burlar o scanner para publicá-los.

## Evidências e credibilidade

Cada avaliação exige descrição da tarefa, relatório, classificação e **dois arquivos reais**: print/vídeo da Skill em uso com identificação e print/vídeo do resultado. Formatos: PNG/JPEG/MP4 (até 1,5 MB cada, por limite do scanner atual). O servidor verifica assinatura de arquivo e requer resultado **clean** do antivírus em ambos; não existe autorização de upload quando o scanner está desabilitado. Evidências permanecem privadas e aguardam verificação humana. Não é permitido autoavaliar nem enviar mais de uma avaliação por usuário e versão.

Após aprovação humana, cada avaliação contribui com Excelente=100, Bom=80, Regular=50, Ruim=25 ou Péssimo=0. O índice é a média das pontuações verificadas; **80% ou mais é Excelente** e menos de 80% é Ruim. O selo automático "Aprovado pela comunidade" requer pelo menos 5 avaliações verificadas e índice >=80. Atualização de metadados não altera os arquivos e mantém o status de auditoria; para substituir arquivos, a nova versão deve ser enviada como nova submissão auditada. O catálogo não tenta revalidar um arquivo antigo usando apenas um formulário de metadados. O selo "Aprovado pelo Roforge" depende exclusivamente de moderação com claim \`app_metadata.roforge_role=admin\`. Estrelas e Hype são independentes da eficácia e um usuário pode conceder no máximo uma reação de cada tipo por publicação. Perfis e créditos levam à página pública do autor.

## Segurança e limites operacionais

A migração aplica RLS a todas as tabelas; público vê apenas publicações aprovadas, avaliações verificadas e perfis públicos. Clientes anônimos/autenticados têm apenas \`SELECT\` nos novos objetos: mutações passam por servidor autenticado e serviço privilegiado. Bucket sem políticas de acesso direto por usuário e \`public=false\`. Não há garantia de detecção absoluta de malware nem de que evidências verificadas representam testes independentes de fato. Revisão humana e antifraude operacional são indispensáveis. Contadores são calculados a partir dos registros, e o ranking agrega uma amostra máxima de 500 publicações por namespace; resultados de catálogos muito grandes exigirão ranking materializado/paginado.

## MCP

O servidor \`/api/mcp\` expõe \`community_upload\`, \`community_list\`, \`community_status\`, \`community_audit\`, \`community_update\`, \`community_delete\`, \`community_star\`, \`community_hype\`, \`community_comment\`, \`community_comments\`, \`community_review\`, \`community_reviews\`, \`community_evidence\`, \`community_rankings\`, \`community_profile\`, \`community_profile_update\`, \`community_report\` e \`community_moderate\`. A propriedade \`namespace\` aceita \`v3\` ou \`v3.5\`, a API V1 trata perfis. Ferramentas com escrita exigem JWT Supabase autenticado. O transporte limita o JSON a 2 MB: evidências grandes devem ser enviadas pela API com suporte de scanner; MCP não permite ignorar verificação.


## Discussões, pedidos, following, notificações e versões

Comentários positivos, negativos ou neutros são separados das avaliações verificadas. Cards exibem total de avaliações, ▲ positivas (Excelente/Bom) e ▼ negativas (Ruim/Péssimo), sem contar Regular como positiva ou negativa.

Discussões abertas e fechadas têm tópicos e respostas. Pedidos usam três páginas: pendentes (não visto/visto), andamento (analisando/em andamento) e finalizados (finalizado/recusado/duplicado). Alterar um status dentro do grupo muda apenas o indicador da mesma página. Votos de apoio a pedidos são únicos por usuário.

Following de autores: GET /api/v1/community/follows, GET/PUT/DELETE /api/v1/community/follows/{author_id}. A lista de categorias vazia significa todas; caso contrário, apenas as categorias escolhidas geram avisos de novas publicações.

Acompanhamento de publicação: GET /watches/{id}, GET /watches, PUT/DELETE /watches com on_release, on_security, on_support, on_discussion e on_request. Central: GET /api/v1/community/notifications, PATCH /notifications/{id}, POST /notifications/read-all. As notificações ficam no banco com RLS, Supabase Realtime e atualização periódica enquanto a página está aberta; não há envio por e-mail ou push externo.

Versões: GET /versions/{submission_id}, POST /versions (submission_id, version, changelog, files), GET /versions/{submission_id}/download?version=...&path=... . Uma versão nova tem auditoria própria e armazenamento privado, nunca herda a aprovação anterior. Arquivos pendentes não substituem a versão vigente. O autor vê as versões pendentes; somente versões aprovadas podem ser baixadas. A promoção usa uma transação de Postgres restrita ao serviço.

Manutenção da publicação: PATCH /support/{id} com active, limited, paused, discontinued, one_off ou unspecified. A V3 cobre Skills/Agents/MCPs e outras capacidades; a V3.5 cobre assets. Operações em escrita requerem JWT Supabase validado.

MCP expõe community_follow, community_unfollow, community_follows, community_notifications, community_notification_read, community_notification_read_all, community_watch, community_unwatch, community_watches, community_threads, community_thread_create, community_thread_detail, community_thread_status, community_thread_reply, community_request_vote, community_versions, community_version_upload, community_version_download e community_support.

**Indicador de leitura do pedido:** o autor abre o tópico e a interface aciona POST /thread/{id}/seen. Se ainda estiver não visto, passa automaticamente para visto sem mudar da página de pendentes; a operação exige propriedade da publicação, é idempotente e possui ferramenta MCP community_request_seen.


### Nova segmentação de API

- V0: utilitários gerais, sistema, conversão, instalação, auditoria e configuração.
- V0.5: documentação e OpenAPI; V1: usuários, perfis, following e notificações.
- V3: publicações de capacidades; V3.5: publicações de assets.
- Os endpoints antigos da V1 geral, V1.5 e V4 ficam disponíveis temporariamente por compatibilidade; clientes novos devem usar o endereço oficial.
- No card, somente o **chip de polaridade de avaliações** é compacto (`▲ N` e `▼ N`); as demais métricas e informações permanecem.


### Roforge Evidence Engine — etapa técnica inicial

`POST /api/v3/community/evidence-precheck` e `POST /api/v3.5/community/evidence-precheck` (JWT obrigatório) recebem `{before:{mediaType,content},after:{mediaType,content}}`. A entrada valida assinaturas de PNG/JPEG/MP4 e limite de 1,5 MB por arquivo, calcula SHA-256 e sinaliza anexos idênticos antes/depois. O MCP expõe `community_evidence_precheck`. O envio de avaliações executa essa triagem e antivírus antes de persistir as evidências; anexos idênticos são recusados. Arquivos distintos **não** comprovam presença da skill, execução ou nexo causal. O resultado permanece pendente de verificação humana; OCR, análise semântica Gemini, execução autenticada e telemetria não estão ativos nesta etapa.

## Fase 4 — dependências, combinações, coleções, roadmap, FAQ e Showcase

### Identidade transversal de recursos

Todas as relações utilizam identificadores canônicos:
- `community:<uuid>` para publicações verificadas no banco.
- `catalog:<tipo>:<slug>` para itens próprios, externos e parceiros curados, incluindo skill, agent, mcp, api, diretriz, vault, asset.
- `external:<slug>` **somente como destino de dependência externa**, acompanhado de nome e fonte HTTPS; não indica instalação segura.

Esta identidade permite combinar entre domínios V3 (capacidades) e V3.5 (assets). Uma Skill pode depender de outras Skills, MCPs, bibliotecas externas ou simplesmente ser sugerida com assets e Vaults. Chaves e referências externas nunca são executadas pelo backend.

### Dependências e combinações

`GET /api/v3/community/resources?q=...` pesquisa todas as fontes suportadas. `GET /api/v3/community/relations/<chave>` retorna dois grupos separados: dependências (`requires`, `optional`, `development`, `incompatible`) e combinações (`works_with`, `similar`). `GET /api/v3/community/suggestions/<chave>` calcula recomendações **heurísticas de metadados** com tags compartilhadas; não certifica compatibilidade técnica. `GET /api/v3/community/dependency-tree/<chave>` calcula fecho transitivo, possíveis ciclos, aviso de bibliotecas externas, ordem estrutural sugerida, sem realizar instalação.

Somente dono/moderador pode cadastrar requisitos formais de publicação própria; terceiros podem propor combinações, que permanecem pendentes até aprovação do dono/moderador. Requisitos/combos possuem versões e observações, com fonte HTTPS para biblioteca externa. Links de bibliotecas ou versões não devem ser tomados como garantia de execução. Há limites de profundidade e tamanho para o grafo, proteção contra ciclos e consultas abusivas.

### Coleções

`/catalogo/colecoes` e `/catalogo/colecoes/[id]` permitem conjuntos públicos, privados e não listados; criação, edição, ordenação manual, inclusão de recursos cruzados, seguir coleções e compartilhar links. `GET /api/v1/community/collections/mine` lista coleções pessoais. `GET /api/v3/community/collections/for/<chave>` lista coleções públicas que utilizam um recurso (inclusive de outros autores); coleções privadas nunca aparecem publicamente. Coleções não listadas exigem link e não aparecem em listagem/busca pública. Cada coleção possui até 100 itens e cada conta até 100 coleções. O planejamento agregado de instalação é informativo: realiza inspeção da árvore de cada item, sem instalar/executar arquivos.

### Roadmap

`/catalogo/comunidade/[id]/roadmap` e a seção em cada recurso curado exibem estados `planned`, `in_progress`, `completed`, `canceled` e progresso de 0 a 100, versões-alvo e ordem. O autor pode transformar um pedido da própria publicação em item de roadmap via `POST /roadmap/from-request`; o registro é único por pedido, e conclusão / andamento sincronizam o indicador do pedido sem criar outra página. Disponível via API e MCP.

### FAQ

`/catalogo/comunidade/[id]/faq` e seção nos itens curados exibem perguntas e respostas do mantenedor, com edição/exclusão/ordenação. O autor pode transformar uma resposta de discussão própria em FAQ por `POST /faq/from-discussion` com IDs de tópico e resposta validados. Texto simples, sem execução de conteúdo do usuário.

### Showcase

`/catalogo/showcase`, `/catalogo/showcase/[id]` e as galerias por recurso armazenam demonstrações de autoria e resultados dos usuários, com até 8 recursos vinculados e até 4 mídias PNG/JPEG/MP4 (1,5 MB por arquivo). Cada arquivo é validado por assinatura, auditado por antivírus e guardado no Storage privado. Sem resultado `clean`, o envio é bloqueado; publicações passam por moderação humana antes de ficar públicas. Mídias públicas são entregues por URLs temporárias. Alteração na descrição envia novamente para moderação. A demonstração **não constitui prova causal** de que a Skill foi utilizada; avaliações verificadas permanecem independentes.

### Autenticação e permissões

Leitura pública somente de conteúdos aprovados e coleções públicas; coleções não listadas acessíveis com URL não adivinhável, nunca enumeradas; privacidade respeitada. Escritas autenticadas com Supabase JWT verificado e propriedade conferida no serviço; moderador requer `app_metadata.roforge_role=admin`. Tabelas `community_relations`, `community_collections`, `community_collection_items`, `community_collection_follows`, `community_roadmap_items`, `community_faq_items`, `community_showcases`, `community_showcase_resources` possuem RLS e sem permissões de escrita direta para `anon` ou `authenticated`. Migrações: `20261213210000_roforge_community_phase4.sql`, `20261213211500_roforge_community_external_references.sql`, `20261213213000_roforge_roadmap_request_sync.sql`, `20261213214500_roforge_showcase_audit_and_unlisted_security.sql`.

O catálogo de APIs documenta os endpoints nos namespaces V1 (coleções pessoais), V3 e V3.5. Os nomes do MCP são os prefixados `community_relation_*`, `community_collection_*`, `community_roadmap_*`, `community_faq_*` e `community_showcase_*`, além de `community_resource_search`, `community_dependency_tree`, `community_suggestions` e consulta por recurso.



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
