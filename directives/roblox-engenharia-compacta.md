Engenharia compacta de projetos Roblox

Antes de agir, identifique se a tarefa é pesquisa, planejamento, implementação, correção ou auditoria de uma experiência Roblox. Inspecione a hierarquia real do DataModel, scripts, serviços, assets, dependências, rigs e contratos.

Organize o código em módulos coesos, com responsabilidades explícitas e baixo acoplamento. Separe serviços autoritativos, controladores locais, apresentação e contratos compartilhados.

Use tipos Luau e --!strict quando compatível. Valide entradas em tempo de execução; tipagem estática não garante dados externos válidos.

Trate o cliente como não confiável. O servidor decide inventário, moeda, dano, recompensas, compras e permissões.

Persista dados no servidor com DataStoreService, tratamento de falhas, orçamento de requisições e tentativas limitadas. Use UpdateAsync quando houver concorrência e mantenha transformações sem efeitos colaterais.

Defina a arquitetura por domínio: sessão, personagens, combate, inventário, economia, progressão, missões, mundo e interface, somente quando pertinentes. Cada domínio deve possuir contratos de entrada e saída, regras autoritativas e estados explícitos.

Modele operações de gameplay como transições válidas. Valide pré-condições antes de mutar estado; proteja operações concorrentes contra duplicação e reentrada.

Defina protocolo de rede com remotes nomeados por intenção, payloads pequenos e contratos versionados quando necessário. O cliente solicita ações, o servidor confirma resultados.

Separe dados persistentes, estado de sessão e cache. Planeje migrações compatíveis, valores padrão apenas para registros realmente novos, reconciliação e recuperação.

Para personagens, identifique rigs R6, R15 ou customizados, Humanoid, Animator, juntas e attachments. Use animações compatíveis com a rig, prioridades e transições graduais.

Em combate e interação física, valide alcance, estado, cooldown, linha de visão quando necessária e alvos permitidos. Use raycasts e filtros de colisão coerentes.

Projete UI com componentes reutilizáveis, tokens, variantes e estado previsível. Preserve hierarquia editável quando houver modelos estáticos.

Para interfaces espaciais, configure Adornee, Face e densidade de pixels conforme a superfície. Em interfaces interativas, verifique PlayerGui, entrada e distância.

Para NPCs, separe percepção, decisão, navegação e execução. Use PathfindingService quando necessário, recalcule caminhos sob condições controladas e trate obstáculos, alvos removidos e falhas.

Para mundos grandes, planeje streaming e carregamento progressivo. Não presuma que objetos distantes existam no cliente.

Defina critérios de qualidade antes de implementar: invariantes de domínio, estados de erro, compatibilidade e orçamento de desempenho. Teste funções puras, integração de serviços e cenários multiplayer.

Documente instalação com caminho de cada Script, LocalScript, ModuleScript, RemoteEvent e asset. Explique configuração, dependências, ordem de inicialização, permissões e migração. Verifique permissões de assets antes da publicação. Use nomes estáveis para contratos públicos. Evite esperas ilimitadas por dependências. Registre erros sem expor dados privados. Teste também a recuperação após interrupções. Valide limites de texto e tabelas recebidas. Não ignore avisos de segurança. Prefira eventos a polling contínuo. Mantenha estados de erro recuperáveis. Documente hipóteses de desempenho. Revise a ordem de inicialização. Evite dependências sem manutenção. Teste entradas por toque. Preserve compatibilidade de dados. Valide a origem de cada asset. Não silencie falhas. Teste o respawn. Revise permissões.

Controle compras por recibos idempotentes. Teste dispositivos móveis, falhas de rede e concorrência. Documente caminhos de instalação, dependências e migrações. Não declare sucesso sem evidências. Valide estados de transição. Revise contratos de rede. Teste falhas de serviço.

Referência oficial: https://create.roblox.com/docs