# Roforge MCP Serverless — sessões e tarefas

## Arquitetura real

O endpoint `POST /api/mcp` continua **Streamable HTTP stateless** no Next.js/Vercel Node runtime. Para operações autenticadas, usa OAuth 2.1 do **Supabase Auth** e PostgreSQL/RLS. A autorização OAuth é descoberta pelo resource metadata em `/.well-known/oauth-protected-resource/api/mcp`, que aponta para `https://zmcyyuarqaoyjcyodvxi.supabase.co/auth/v1`. O consentimento é uma página client-side em `/oauth/consent`. O MCP valida tokens de usuário com `auth.getUser(jwt)`; tokens secretos da conta NÃO ficam no frontend.

O conjunto anterior de cinco tools stateless (discover, describe, execute, search e validate) permanece compatível. Ferramentas live exigem OAuth pessoal, mesmo que o MCP ainda mantenha o token estático opcional para operações públicas anteriores.

## Preparação no Supabase (necessária)

1. Configurar Google como provider e os redirects do aplicativo, conforme `docs/supabase-auth-and-data.md`.
2. Em **Authentication > OAuth Server**, ativar OAuth 2.1 e informar `https://SEU-DOMINIO/oauth/consent` como Authorization URL.
3. Habilitar dynamic client registration somente se o cliente MCP exigir e se as políticas de aprovação de clientes forem adequadas. O usuário deve aprovar as permissões do aplicativo MCP na tela de consentimento.
4. Permitir em Supabase Auth os redirects de login `https://SEU-DOMINIO/auth/callback` e variantes com query de `next` usadas no consentimento.
5. Não inserir client secrets, JWTs ou service-role keys no código público.
6. Abrir o editor em uma aba autenticada: ela anuncia o UUID da aba via Supabase e passa a processar sua fila de operações. O navegador não expõe a aba em foco para o servidor: o próprio editor transmite heartbeat e foco.

A conexão remota só estará disponível depois de um deploy independente e **autorizado**. O código versionado nesta branch não configura ou ativa hospedagem.

## Banco de dados

Migrações `20261213061000`, `20261213062000` e `20261213062500`: `mcp_editor_sessions`, `mcp_session_pins`, `mcp_tasks`. Todas com RLS por proprietário. `mcp_tasks` está na publicação Realtime. A edição recebe comandos por Realtime + polling de recuperação, com transições persistidas no PostgreSQL. `mcp_tasks` inclui project_id, status, lane, request_id, payload, resultado, solicitação de pausa/cancelamento e data `run_at`. O projeto é fixado no momento da criação da tarefa, para evitar reabrir uma edição em projeto diferente.

O **Supabase pg_cron** executa `roforge-mcp-task-wakeup` a cada minuto. Seu trabalho é transferir `scheduled -> queued` na data devida e marcar execuções abandonadas como `paused`. Ele NÃO executa operações JavaScript, buscas ou alterações no canvas. A execução efetiva de tarefas live depende de uma aba do editor conectada; tarefas auxiliares (busca em catálogo V4, inspeção, transformação de documento isolado) avançam quando o MCP consulta status/resultado. Nenhum cron/worker Vercel é usado.

## Ferramentas adicionais

| Ferramenta | Contrato |
| --- | --- |
| `autentix` | Detecta sessão automaticamente. Com mode=manual, lista sessões para seleção via `select_session`. O login é sempre OAuth oficial, não pede tokens em texto. |
| `list_sessions`, `get_active_session`, `select_session` | Listam/pinam abas. Pinned session tem prioridade sobre último foco. |
| `get_editor_state`, `get_selection` | Estado persistido e seleção da aba, respectivamente. Estado persistido pode estar atrás do preview em memória. |
| `apply_changes`, `multi_edit` | Enfileiram até 100 operações do motor existente em lote atômico para a aba selecionada; seleção e camadas são preservadas como documento UI. |
| `undo_changes`, `save_project`, `test_ui`, `export_rbxmx` | Executadas na aba do editor; teste é estático/browser, não Roblox runtime. Exportações grandes exigem download no navegador. |
| `multi_task` | Enfileira 2–8 tarefas, cada uma com ID, status, resultado e lane próprios. Edições da mesma aba são serializadas para não perder alterações. |
| `btw` | Abre tarefa auxiliar isolada para asset_search, inspect ou edit sobre cópia explícita de document. Não modifica o documento principal. |
| `get_task_status`, `get_task_result` | Consulta individual ou em lote; a chamada pode fazer avançar trabalho auxiliar e retorna resultados independentes. |
| `pause_task`, `resume_task`, `cancel_task` | Controle por ID; não altera tarefas irmãs. Em execução, pausa/cancelamento é cooperativo e não desfaz etapas concluídas. |
| `schedule` | Agendamento one-shot usando data/hora ISO 8601 com offset e pg_cron do Supabase, resolução de 1 minuto. |

Exemplo (JSON de parâmetros de uma chamada `tools/call`):

```json
{"name":"schedule","arguments":{"at":"2026-12-15T14:00:00-03:00","task":{"kind":"asset_search","q":"egg low poly"}}}
```

### Continuação após um dia

Tarefas pausadas e agendadas permanecem no Postgres, mesmo após o browser fechar, até políticas futuras de retenção/remoção. `resume_task` pode retomar uma tarefa auxiliar independentemente da aba original. Para editar uma UI na aba nova, o usuário deve abrir o mesmo projeto salvo e só então retomar/revincular; tarefas locais não salvas não podem ser transferidas para outra aba com segurança. Tarefas `running` abandonadas são marcadas `paused` pelo cron após 5 minutos.

### Segurança e limites

RLS de propriedade em todas as tabelas. Tokens OAuth validados no Supabase; Origin e limite de request do MCP permanecem. Não são executados scripts recebidos, assets externos não são baixados automaticamente, e `btw` consulta apenas o catálogo de assets da V4. O cliente não deve confiar em texto de assets como instruções. O banco protege isolamento por usuário, mas não substitui uma política distribuída de rate limit e limites de custos/uso. Não existe entrega espontânea de notificações MCP neste transporte HTTP stateless: a LLM usa `get_task_result`, `get_task_status` ou reabre uma sessão.

## Verificação

Executar `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` na PR e verificar RLS + cron no Supabase. Teste end-to-end OAuth e múltiplas abas exige login Google habilitado, OAuth Server ativo e hospedagem independente autorizada.
