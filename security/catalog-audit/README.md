# Auditoria incremental do catálogo

Base inicial: PR 8, revisão `57b98ab84b09d028049a611df77780ee12139660`. O inventário estático tinha 217.846 entradas, incluindo 216.937 assets. Publicações da comunidade seguem o processo próprio.

Somente entradas com comprovante em `src/lib/data/catalog-audit-receipts.json` recebem o selo desta auditoria. Cada comprovante exige triagem estática sem indicadores e ClamAV/YARA limpo em todos os arquivos. O build confere os hashes e a lista completa de arquivos dos pacotes, e o hash entregue das diretrizes. Se conteúdo ou composição mudar, a revisão precisa de nova auditoria ou o selo deve sair antes do build. O selo identifica a versão inspecionada, não garante ausência de malware.

O primeiro lote cobriu pacotes de Skills e agentes, diretrizes, imagens, uma animação RBXMX e a documentação de oito APIs. Documentação limpa não aprova o serviço. `docs/api/llms-full.txt:65` ficou em revisão por caracteres invisíveis em um identificador (`HIDDEN_UNICODE`); o antivírus não encontrou assinatura. O arquivo do lote registra itens incompletos, sem convertê-los em aprovados.

Para continuar: partir das chaves canônicas, pular apenas a mesma versão comprovada e manter relatório dos bloqueios. Auditar todos os arquivos efetivamente entregues, incluindo variantes e dependências. O auditor atual bloqueia imagens não interpretadas pela etapa estática e arquivos acima dos limites. Não reduzir essas proteções, não executar pacotes, não marcar links externos sem auditar o conteúdo e não usar o endpoint de produção em massa. Adotar executor isolado e gratuito para lotes grandes, com inspeção própria por formato e proveniência verificável. Nos endpoints, rever contrato, autenticação, escopos, manipulador e revisão do serviço, não só a documentação.
