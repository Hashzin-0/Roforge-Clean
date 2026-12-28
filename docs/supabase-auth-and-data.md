# Supabase — autenticação Google e workspace Roforge

Projeto: https://supabase.com/dashboard/project/zmcyyuarqaoyjcyodvxi

## Banco de dados

A migração em `supabase/migrations/20261213053000_roforge_google_auth_and_user_workspace.sql` cria as tabelas `profiles`, `ui_projects`, `user_favorites` e `user_preferences`, com políticas RLS por usuário autenticado. Ela já foi aplicada no projeto Supabase vinculado.

- `profiles`: dados públicos do perfil (nome/avatar), criados automaticamente em um trigger `auth.users`; nunca usados para conceder permissões.
- `ui_projects`: documentos versionados do editor 2D/3D (incluindo Parts, câmera, motion, responsive e interações). Proteção por `owner_id = auth.uid()`.
- `user_favorites` e `user_preferences`: tabelas de apoio à personalização, prontas para uso pelos componentes de catálogo; não alteram os catálogos públicos existentes.
- Documentos enviados são validados pelo schema Zod existente. O limite de envio do editor é 12 MB; a tabela impõe teto adicional de 16 MB em JSONB.

## OAuth do Google (configuração no Dashboard)

1. Crie o aplicativo OAuth no Google Auth Platform com os escopos `openid`, `email` e `profile`.
2. Em **Authorized redirect URIs** do Google, cadastre exatamente:
   `https://zmcyyuarqaoyjcyodvxi.supabase.co/auth/v1/callback`
3. Em Supabase **Authentication → Providers → Google**, habilite o provedor e informe o Client ID e Client Secret, **somente no Dashboard**.
4. Em Supabase **Authentication → URL Configuration**, adicione `https://roforge.vercel.app/auth/callback` às URLs permitidas de redirecionamento (e localhost para desenvolvimento). Ajuste o Site URL à URL real do aplicativo.
5. Confirme a URL efetiva do site, domínio, tela de consentimento e usuários de teste antes de validar o login end-to-end.

As ferramentas atuais de acesso ao banco não configuram as credenciais do provedor Google. Nunca coloque o Client Secret ou chaves `service_role` no GitHub ou em variáveis `NEXT_PUBLIC_*`.

## Código e variáveis públicas

O site usa `@supabase/ssr` e `@supabase/supabase-js` com login PKCE e cookies para sessão. O callback `/auth/callback` troca o código OAuth por sessão e retorna ao editor. A persistência acontece diretamente pelo SDK da conta autenticada, passando pela RLS; nenhum endpoint público usa a service role.

Variáveis opcionais para sobrescrever os **identificadores públicos** embutidos no aplicativo:

```env
NEXT_PUBLIC_SUPABASE_URL=https://zmcyyuarqaoyjcyodvxi.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

O catálogo permanece público. O editor pode ser usado sem login, mas salvar/carregar na nuvem exige Google. O salvamento automático entra em ação após o primeiro salvamento e aguarda 1,8 s de inatividade. Mudanças pendentes são salvas antes de alternar documentos. Em falhas, o documento em memória permanece disponível, com mensagem de erro; recomendamos exportar também o arquivo RBXMX como cópia de segurança.

## Sincronização granular do editor e das notificações

A migração `20261228214213_roforge_private_project_deltas.sql` adiciona um feed
privado **a ser aplicado antes da publicação do frontend**. A abertura lê só os
100 projetos mais recentes (e uma linha de margem), sem o JSON de suas cenas.
Um Broadcast privado por proprietário atualiza a lista pelo ID do projeto.
Apenas o projeto aberto busca um novo documento quando sua revisão mudou.
Salvar devolve o resumo canônico da mesma transação; não há leitura extra da
lista ou do resumo no caminho migrado. Uma mudança Live não troca a revisão
local de base se houver edições pendentes; o editor sinaliza o conflito
sem sobrescrever a cena. Se o projeto for excluído em outro aparelho, a cópia
aberta fica disponível localmente, sem recriar automaticamente o original.

Cada proprietário tem uma sequência serializada na transação do projeto.
Na reconexão, o cliente recupera só mudanças posteriores ao cursor, incluindo
exclusões. O histórico guarda as últimas 512 mudanças por proprietário,
com recuperação pela lista de resumos se o cursor expirar. O canal e o
histórico têm regras por conta e não contêm documentos. Sem a nova migração,
o editor usa as operações existentes com leitura de resumos na abertura e
na recuperação, sem recorrer a um canal global de exclusões.

Sino e tela de notificações compartilham uma sessão em memória por conta, uma
assinatura de INSERT/UPDATE e uma contagem por lote de eventos. O sino sozinho
não busca mensagens; a caixa aberta integra as linhas recebidas, e uma marcação
atualiza o item pela resposta do servidor. Sem sondagem periódica; reconexão
e retorno à aba permitem conciliar a contagem e, se aberta, a caixa. Alterações
cascateadas e mensagens de notificação perdidas durante a suspensão da aba são
conciliadas nessa leitura privada; a caixa não tem o histórico durável do
editor. O endpoint V1 de notificações conserva a resposta padrão e também
aceita `count_only=1`, `rows_only=1` ou o ID de uma notificação da própria
conta. Nenhum desses dados usa cache público.

## Verificações

Execute os testes habituais: `npm run typecheck`, `npm run lint`, `npm run test` e `npm run build`. Para autenticação Google real, é necessário terminar a configuração OAuth e efetuar login interativo no domínio autorizado.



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
