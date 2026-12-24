# Vinculação Discord

## Pelo Discord

Execute `/gui conectar` sem código. O botão privado abre o Roforge. Uma sessão
existente é reutilizada; sem sessão, o login Google retorna ao vínculo. O Discord
solicita autorização quando necessário. Após confirmar a identidade, o usuário
volta ao canal de origem. O convite expira em dez minutos.

## Pelo Roforge

Em **Perfil → Discord · Gui**, clique em **Conectar Discord**. A autorização
identifica a conta Discord e salva o vínculo. O usuário é direcionado ao Discord
e pode usar o Gui sem gerar código. A opção de código manual continua disponível
em **Usar código manual**.

## Configuração

No projeto Vercel do Roforge, configure `DISCORD_OAUTH_CLIENT_ID` e
`DISCORD_OAUTH_CLIENT_SECRET` da aplicação do bot principal. No Developer
Portal dessa aplicação, em OAuth2 → Redirects, cadastre exatamente
`https://roforge.vercel.app/api/v1/discord/oauth`, ou o valor HTTPS de
`DISCORD_OAUTH_REDIRECT_URI` se usar outro domínio. O domínio deve ser o mesmo
que o bot usa em `ROFORGE_BOT_API_URL`. Mantenha também
`ROFORGE_DISCORD_TOKEN_KEY`, `ROFORGE_BOT_SHARED_SECRET` e a chave de serviço
do Supabase configuradas apenas no servidor.

Aplique a migração `20261220030106_discord_connect_tickets.sql`, publique o
site e o bot e registre novamente os comandos com `REGISTER_COMMANDS=true`.
O código manual permanece compatível com o comando. Tickets são aleatórios,
expiram em dez minutos e são consumidos uma única vez. O OAuth valida state,
PKCE, sessão Roforge e identidade Discord. Tokens de acesso Discord não são
persistidos. A sessão delegada do Roforge expira conforme o Supabase e pode
ser renovada no perfil.
