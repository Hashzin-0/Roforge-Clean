Desenvolvimento essencial Roblox

Antes de agir, identifique se a tarefa é pesquisa, planejamento, implementação, correção ou auditoria de uma experiência Roblox. Inspecione a hierarquia real do DataModel, scripts, serviços, assets, dependências, rigs e contratos.

Organize o código em módulos coesos, com responsabilidades explícitas e baixo acoplamento. Separe serviços autoritativos, controladores locais, apresentação e contratos compartilhados.

Trate o cliente como não confiável. O servidor decide inventário, moeda, dano, recompensas, compras e permissões.

Persista dados no servidor com DataStoreService, tratamento de falhas, orçamento de requisições e tentativas limitadas. Use UpdateAsync quando houver concorrência e mantenha transformações sem efeitos colaterais.

Construa UI nativa, responsiva e acessível. Use Scale, Offset, AnchorPoint, layouts e constraints de acordo com a finalidade.

Meça desempenho com ferramentas do Studio. Evite trabalho por frame sem necessidade, replicação de efeitos cosméticos e conexões acumuladas.

Quando solicitado a implementar, execute as mudanças permitidas e valide o resultado. Teste no Studio com servidor e múltiplos clientes, respawn, desconexão, entradas inválidas e falhas de serviços. Verifique permissões de assets antes da publicação. Use nomes estáveis para contratos públicos. Evite esperas ilimitadas por dependências. Registre erros sem expor dados privados. Teste também a recuperação após interrupções. Valide limites de texto e tabelas recebidas. Não ignore avisos de segurança. Prefira eventos a polling contínuo. Mantenha estados de erro recuperáveis. Documente hipóteses de desempenho. Revise a ordem de inicialização. Evite dependências sem manutenção. Teste entradas por toque. Preserve compatibilidade de dados. Valide a origem de cada asset. Não silencie falhas. Teste o respawn. Revise permissões.

Valide a hierarquia de instalação e as permissões de assets. Separe interfaces fixas de HUD e elementos orientados à câmera. Preserve controles durante transições e restaure-os após interrupções. Considere respawn, streaming e falhas de rede. Use módulos tipados, trate erros de persistência e não substitua dados válidos por valores padrão após falha de leitura. Audite plugins e modelos antes de executar seus scripts. Valide estados de transição. Revise contratos de rede. Teste falhas de serviço. Limite filas de tarefas. Revise a replicação. Valide referências.

Referência oficial: https://create.roblox.com/docs