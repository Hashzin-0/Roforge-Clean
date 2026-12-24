# Roforge no Discord

O bot usa o backend do Roforge e os contratos MCP existentes. O usuário vincula
sua conta em Perfil → Discord · Gui com um código de uso único. A sessão delegada
tem a validade do access token Supabase. Após expirar, use **Renovar acesso do Gui**
no perfil. Desconectar remove a delegação. Nenhum refresh token é armazenado.

## Configuração

Aplique as migrações `20261219210000_discord_voice_bridge.sql` e
`20261219220000_discord_tool_delegation.sql` no Supabase, nesta ordem.
Configure no backend Roforge `ROFORGE_DISCORD_TOKEN_KEY` com um segredo aleatório
de pelo menos 32 caracteres, além do segredo da ponte e da credencial administrativa
Supabase já exigidos. Guarde a chave somente no servidor. Alterá-la invalida
as delegações existentes; os usuários podem renová-las no perfil.

## Recursos

A ponte publica os contratos MCP existentes e ferramentas de projetos salvos.
As operações usam a identidade Supabase do usuário e as políticas RLS existentes.
Alterações exigem confirmação individual no Discord. Projetos 2D e 3D podem ser
criados, editados em lote, testados estaticamente, exportados, renomeados e excluídos.
Os recursos da comunidade, catálogo, Studio, tarefas e Vault seguem as permissões
e a disponibilidade dos respectivos serviços. EditorJogo e Geração3D permanecem
indisponíveis enquanto os motores do Roforge não forem lançados.

Os resultados privados são entregues por mensagem privada. A voz exige consentimento
de processamento no servidor. Acesso a uma sessão de editor ao vivo depende de
uma sessão ativa do usuário. O modelo de voz recebe apenas resultados públicos
de descoberta; resultados pessoais são enviados ao usuário por mensagem privada.

Ferramentas adicionais permitem consultar e atualizar o perfil, as preferências
e os favoritos da conta. Use `/roforge ferramentas` para consultar os contratos.
