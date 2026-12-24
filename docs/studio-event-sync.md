# Sincronização do Roforge Studio

O plugin recebe invalidações pelo Supabase Realtime via WebSocket. A API autenticada continua sendo a fonte dos documentos e comandos. O site acompanha alterações de projetos pelo canal PostgreSQL Changes e vínculos pelo canal privado da conta.

## Fluxos

- Web → Studio: salvar uma revisão do projeto ou enfileirar um comando emite um evento. O plugin busca a revisão ou o comando e confirma sua aplicação.
- Studio → web: alterações locais observadas são agrupadas por 450 ms e enviadas com a revisão esperada. O site recebe a mudança pelo Realtime.
- Vinculação e OAuth: a aprovação no navegador emite um evento para o plugin. Há uma consulta inicial após a inscrição para recuperar eventos ocorridos durante a conexão.
- Reconexão: o cliente reconecta com espera progressiva e consulta o estado atual uma vez ao entrar no canal. O heartbeat Phoenix mantém o WebSocket ativo a cada 25 segundos e não consulta projetos nem contas.

Não há consulta periódica de sincronização em repouso. Processamentos de assets no Roblox sem webhook disponível e comandos interrompidos usam uma nova consulta apenas enquanto houver trabalho pendente. Falhas de rede usam tentativas progressivas. O botão de atualização permanece disponível para diagnóstico.

## Segurança e operação

Os canais do plugin usam identificadores derivados de segredos aleatórios e transportam somente sinais sem dados. Leituras e gravações permanecem protegidas pelo token da sessão. Os canais da conta no navegador são privados e protegidos por RLS. Não publique URLs de conexão ou tokens de sessão em logs.

A migração `20261217141057_studio_event_sync.sql` instala os gatilhos e a política de acesso. O plugin exige acesso de rede aos domínios do Roforge e do Supabase conforme os avisos do Roblox Studio. Atualize o plugin local para usar o protocolo por eventos.
