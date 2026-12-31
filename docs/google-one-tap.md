# Login rápido com Google (One Tap)

O Roforge usa o Google Identity Services (GIS) para oferecer o seletor de contas
Google a visitantes sem sessão. O navegador e o Google decidem se o aviso aparece
e seu formato, inclusive com FedCM; não é um modal HTML estilizado pelo site.
O botão **Entrar** com OAuth continua disponível quando o prompt não aparece,
é dispensado ou a integração não está configurada.

## Configuração

1. No Google Cloud Console, abra o cliente OAuth **Web application** já usado
   pelo provedor Google do Supabase. Em **Authorized JavaScript origins**,
   adicione a origem de produção exata (por exemplo
   `https://roforge.vercel.app`) e, para desenvolvimento,
   `http://localhost:3000`. Adicione outros domínios explicitamente, se usados.
2. O projeto Supabase padrão já usa seu Client ID público de Web OAuth como
   fallback. Para outro projeto, configure `NEXT_PUBLIC_GOOGLE_CLIENT_ID` no
   Vercel com o ID público correspondente (`…apps.googleusercontent.com`).
   Refaça o build após alterar a variável. Para desativar somente o One Tap,
   defina `NEXT_PUBLIC_GOOGLE_ONE_TAP_ENABLED=false` e refaça o build.
   Nunca exponha o Client Secret no navegador ou em uma variável pública.
3. Em Supabase → Authentication → Providers → Google, mantenha o provedor
   habilitado e o mesmo Client ID autorizado. Mantenha a verificação de nonce
   habilitada. O Client Secret fica somente no painel do Supabase. Preserve a
   URL de callback OAuth indicada pelo Supabase para o botão de fallback.
4. Teste em uma janela com uma conta Google ativa e outra sem sessão no Roforge.
   O navegador pode suprimir o prompt por preferência, política, cookies ou
   limites do FedCM. Se isso ocorrer, use **Entrar**. Após sair do Roforge,
   o prompt é suprimido nesta aba para evitar um novo login imediato.

## Segurança e privacidade

O SDK é carregado apenas para visitantes sem sessão, em páginas elegíveis e
quando o Client ID está configurado. Um nonce aleatório é criado por tentativa;
somente seu SHA-256 é enviado ao GIS. O token retornado e o nonce original são
entregues a `supabase.auth.signInWithIdToken` para validação e criação da sessão.
O token não é registrado em logs nem armazenado pela aplicação. O Supabase
gerencia a sessão. Não há login automático sem interação: `auto_select` é falso.
O Google pode processar dados técnicos ao carregar o SDK; consulte também suas
políticas de privacidade e informe esse uso na política do site.

Referências: [Google One Tap](https://developers.google.com/identity/gsi/web/guides/display-google-one-tap),
[Google FedCM](https://developers.google.com/identity/gsi/web/guides/fedcm-migration),
[Supabase Google](https://supabase.com/docs/guides/auth/social-login/auth-google#one-tap-with-nextjs),
[signInWithIdToken](https://supabase.com/docs/reference/javascript/auth-signinwithidtoken).
