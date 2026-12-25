# Gemini Live — Roforge

## Auditoria de integração (2026-12-15)

- Código-fonte N-simple: `hooks/useGeminiLiveAgent.ts`, `lib/liveSession.ts`, `lib/audioStreamer.ts` e o fluxo de tokens em `app/api/gemini/live-token/route.ts`.
- Código-fonte Obra-Engep: `src/components/RobotHeadAvatar.tsx` (usa `robot-heads` com cabeça retangular, antena, paleta cinza-azulada) e `src/components/VoiceAgentOrbModal.tsx`.
- Roforge atual: rotas por `src/app/api/[...path]/route.ts` + `src/lib/server/api-router/registry.generated.ts`; sessão OAuth Supabase; `useMcpEditorBridge` usa `UiApiOperationSchema` e `applyApiOperations`; Engine em `/engines?tab=interfaces|editor|geracao`. A API 2D/3D é funcional, Game Editor e Geração3D não devem ser descritos como executáveis.
- Para não importar a UI de chat do Obra-Engep nem adicionar dependências visuais, o robô foi refeito em SVG usando as formas e cores documentadas no componente de origem. Não é uma cópia binária do pacote `robot-heads`.

## Arquitetura

1. Somente ao clicar no robô, o navegador solicita acesso ao microfone e autenticação Supabase ativa.
2. `POST /api/v1/voice/live-token` valida Origin, Bearer Supabase, disponibilidade da chave de servidor e emite um token temporário com `POST https://generativelanguage.googleapis.com/v1beta/auth_tokens`. `GEMINI_API_KEY` é obrigatória e **não** recebe prefixo público.
3. O cliente abre WebSocket direto no endpoint BidiGenerateContentConstrained com token temporário. Não existe proxy de áudio serverless nem nova função física; é uma rota do dispatcher único.
4. AudioWorklet converte PCM do microfone para mono PCM16/16 kHz; saída PCM16/24 kHz é agendada no Web Audio, com interrupção de reprodução quando necessário.
5. A UI usa o robô, controles de voz e informações de acessibilidade. Não exibe nem armazena transcrições; o balão Skybox mostra notificações operacionais.
6. As ferramentas permitidas são navegação por lista fechada, pesquisa de catálogo e editor (inspect, addNode, setProperty, addMotionPreset, undo, save). As operações reutilizam o mecanismo do MCP e validação Zod. Remoções e substituições destrutivas não são permitidas por voz.
7. O cliente recebe a atualização de handle de retomada e tenta reconectar até três vezes com o mesmo token, quando válido, ou solicita outro token. Não é prometida continuidade absoluta em quedas de rede. Ao sair do site, recursos de áudio e WebSocket são liberados.

## Segurança, custos e privacidade

- Exige login Google/Supabase, HTTPS e navegador com AudioWorklet. A comunicação de áudio é direta navegador–Google após ativação explícita.
- Não registrar tokens, áudio, transcrições ou chaves nos logs. O controle de frequência do endpoint é local à instância, **não** uma cota distribuída de produção. Limites de faturamento e proteção global devem ser configurados no projeto Google e borda.
- Nunca executar instruções de conteúdo catalogado como se fossem instruções do sistema. Os dados de catálogo são limitados na resposta ao modelo; operações de edição passam por allowlist e schema.
- Não há persistência de transcrição; o próprio provedor Google pode aplicar políticas de retenção e processamento. Revise a política do serviço antes da publicação.
- A conexão é encerrada ao clicar no robô. Não capturar câmera ou tela.
- `GEMINI_API_KEY` é a única nova variável de ambiente obrigatória. A credencial privada deve ser definida no provedor de runtime autorizado, nunca no repositório.

## Validação

- `npm run api:check` — registro gerado atualizado.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` — verificações automatizadas de integração.
- Teste manual com conta Supabase e projeto Google válido: início/encerramento, permissão de microfone, áudio de entrada/saída, mute, interrupção, reconexão, navegação, inspect do editor, criação de nó, mudança de propriedade, animação, undo e salvamento.
- Teste em mobile, navegador sem microfone, API key ausente, token inválido/expirado, sessão não autenticada, rate limit e editor fechado.
- **A aprovação no CI não comprova áudio real ou execução no Roblox Studio.** Esses passos precisam de navegador com microfone, credenciais runtime e uma sessão real.

Referências: [Gemini 4 Live](https://ai.google.dev/gemini-api/docs/models/gemini-4-live), [WebSocket](https://ai.google.dev/gemini-api/docs/live-api/get-started-websocket), [Ephemeral Tokens](https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens), [Ferramentas](https://ai.google.dev/gemini-api/docs/live-api/tools).

## Ativação por saudação

A preferência Gui vem habilitada e pode ser desativada em Perfil → Interface. A escuta começa após a autorização explícita do microfone nessa seção. O navegador também precisa conceder permissão e permitir AudioContext. A preferência e o consentimento são locais ao navegador.

Com a aba visível e uma sessão autenticada, o cliente envia PCM ao Gemini Live e habilita `inputAudioTranscription` durante a espera. O reconhecimento de saudações seguido de Gui ocorre no cliente. Respostas de áudio e chamadas de ferramentas são descartadas até a ativação. O Roforge não exibe nem persiste transcrições. O envio ao provedor pode consumir cota e está sujeito às políticas do Gemini. A escuta em espera é encerrada quando a aba fica oculta, a opção é desativada ou a sessão termina. O suporte à consulta de permissão do navegador é necessário para retomada automática. Quando o navegador restringe áudio sem interação, uma interação com a página pode ser necessária.

Referências [Transcrição de áudio](https://ai.google.dev/gemini-api/docs/live-api/capabilities#audio-transcription) e [tokens efêmeros](https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens).


## Intenção e conexão Discord

O Gemini Live continua responsável pelo áudio. Transcrições de entrada são enviadas ao endpoint autenticado `/api/v1/voice/intent`, que classifica o destinatário com o SDK OpenRouter e o roteador `openrouter/free`. O modelo gratuito escolhido pode variar e pode atingir limites de uso. Falas ambientes são ignoradas. Uma intenção ambígua leva à pergunta “Foi comigo?” e impede ferramentas até esclarecimento.

O serviço Discord usa `/api/v1/discord/bridge` com um segredo exclusivo entre servidores. A política por servidor, o consentimento e as restrições temporárias ficam no Supabase. A conexão de contas usa um código de uso único gerado em Perfil. Rascunhos do Gui são salvos na conta vinculada e aparecem no perfil. Eles não alteram documentos de editor existentes.

Configure `OPENROUTER_API_KEY`, `ROFORGE_BOT_SHARED_SECRET` (ao menos 32 caracteres), `GEMINI_API_KEY` e a chave administrativa Supabase no servidor. Aplique a migração de voz Discord antes de ativar o bot. Consulte o README do RoforgeDBot para permissões e aviso aos membros.

## Modo /dev e Ping

O seletor **Modo /dev** fica no dock do robô. A preferência também pode ser alterada
em uma sessão de voz ativa com **Gui, /dev medium**, **Gui, /dev max** ou **Gui,
 /dev off**. Acrescente **ping** para selecionar a variante com bips
(`/dev medium ping` e `/dev max ping`). A opção é local ao navegador.

- **Medium:** ação em primeiro lugar, no máximo um aviso curto se houver demora
  e uma resposta breve no final. Trechos longos são descartados por inteiro.
- **Max:** não reproduz o áudio gerado pelo modelo. Só diz **Pronto.** quando
  há resultado verificado de uma tarefa longa ou de várias operações reais.
  Tarefas curtas, esperas, confirmações e falhas não geram fala.
- **Ping:** substitui a fala por um bip ascendente no sucesso, três pulsos
  quando se pede o status de uma ação em andamento e um bip descendente na
  falha. O motivo humanizado aparece no balão do robô apenas quando solicitado. Os sons respeitam
  o volume e o mudo do assistente; o dock mostra os estados mesmo sem áudio.

O modo muda a saída imediatamente. O nível de raciocínio
(`MEDIUM` ou `HIGH`, máximo disponível no Gemini 4 Live) é definido ao abrir
a conexão; mudar o modo no meio da chamada não derruba o trabalho em curso.
Os modos de raciocínio usam ferramentas `NON_BLOCKING` e só encerram a tarefa
quando a interação termina, não num `turnComplete` intermediário com
`interactionStatus: IN_PROGRESS`. Veja a [documentação de ferramentas do
Gemini Live](https://aistudio.google.com/docs/live-api/tools#async-function-calling)
e a [referência do WebSocket](https://aistudio.google.com/api-reference/live).

O seletor não altera as permissões de nenhuma ferramenta. Perguntas de status e
de motivo de falha são respondidas localmente, sem disparar operações.

## Notificação Skybox e logs da Vercel

A ferramenta de voz `notify_skybox` (interface **/notify-skybox**) só pode
apresentar uma falha observada, não aceita texto arbitrário e nunca lê o erro.
O balão acompanha o robô, desenha o contorno e mostra dois pontos animados
antes de revelar a mensagem. Em Ping, primeiro soa apenas o bip de falha;
o balão é mostrado quando a pessoa pede o motivo. Fora de /dev, a conversa
normal por voz continua, exceto a leitura de erros, que usa o balão.

`POST /api/v1/voice/diagnostics` aceita apenas diagnóstico tipado e autenticado
da origem do Roforge (máximo de 1 KiB, 30 eventos/minuto por conta na instância).
O log de Runtime da Vercel recebe o evento `roforge_voice_tool_failure` com
nome da ferramenta, categoria técnica, status HTTP e duração. Não recebe
transcrição, argumentos, tokens, identificadores de conta nem o texto bruto
do erro. O envio é complementar e não bloqueia a operação nem o balão.
