# Auditoria incremental do catálogo

Base inicial: PR 8, revisão `57b98ab84b09d028049a611df77780ee12139660`. O inventário estático tinha 217.846 entradas, incluindo 216.937 assets. Publicações da comunidade seguem o processo próprio.

Somente entradas com comprovante em `src/lib/data/catalog-audit-receipts.json` recebem o selo desta auditoria. Cada comprovante exige triagem estática sem indicadores e ClamAV/YARA limpo em todos os arquivos. O build confere os hashes e a lista completa de arquivos dos pacotes, e o hash entregue das diretrizes. Se conteúdo ou composição mudar, a revisão precisa de nova auditoria ou o selo deve sair antes do build. O selo identifica a versão inspecionada, não garante ausência de malware.

O primeiro lote cobriu pacotes de Skills e agentes, diretrizes, imagens, uma animação RBXMX e a documentação de oito APIs. Documentação limpa não aprova o serviço. `docs/api/llms-full.txt:65` ficou em revisão por caracteres invisíveis em um identificador (`HIDDEN_UNICODE`); o antivírus não encontrou assinatura. O arquivo do lote registra itens incompletos, sem convertê-los em aprovados.

Para continuar: partir das chaves canônicas, pular apenas a mesma versão comprovada e manter relatório dos bloqueios. Auditar todos os arquivos efetivamente entregues, incluindo variantes e dependências. O auditor atual bloqueia imagens não interpretadas pela etapa estática e arquivos acima dos limites. Não reduzir essas proteções, não executar pacotes, não marcar links externos sem auditar o conteúdo e não usar o endpoint de produção em massa. Adotar executor isolado e gratuito para lotes grandes, com inspeção própria por formato e proveniência verificável. Nos endpoints, rever contrato, autenticação, escopos, manipulador e revisão do serviço, não só a documentação.

## Selo de origem para conteúdo próprio

A pedido do mantenedor, as APIs, MCPs, plugins, Skills e agentes de autoria do Roforge exibem o selo **Oficial** sem depender da auditoria externa. Esse selo confirma autoria/proveniência e é distinto de **Verificado** da auditoria de segurança. Ele não muda o resultado histórico de nenhum arquivo, não abrange o Roblox Open Cloud, não se aplica a recursos de terceiros ou envios da comunidade e não libera o achado de caracteres invisíveis da documentação.

Lotes grandes devem ser divididos pelos limites naturais dos arquivos. A parte incompleta não herda o selo da parte limpa. Um arquivo grande demais para a rota de auditoria vai para um executor isolado que aceite seus bytes integrais; fragmentar o binário ou escanear só o cabeçalho não substitui a análise completa. Respeitar limites de requisição e recuar quando o serviço retornar 429, sem abrir execuções paralelas para contornar cotas.
