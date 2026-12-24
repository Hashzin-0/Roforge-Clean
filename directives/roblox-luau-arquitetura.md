# Arquitetura e modularidade Luau

Organize módulos por domínio e responsabilidade. Preserve contratos existentes e use --!strict em módulos novos quando compatível.

- Separe serviços autoritativos do servidor, controladores do cliente e módulos compartilhados sem segredos.
- Use ServerScriptService e ServerStorage para código e dados privados; ReplicatedStorage para contratos e recursos compartilhados.
- Evite dependências circulares, estado global implícito e inicialização dependente de ordem acidental.
- Defina tipos para entradas, saídas e estados; valide dados externos em execução, mesmo quando tipados.
- Centralize inicialização e encerramento; desconecte RBXScriptConnections, cancele tarefas e destrua instâncias quando não forem mais necessárias.
- Use WaitForChild com limites quando a replicação for incerta e trate ausência de dependências.
- Preserve comportamento durante respawn, entrada e saída de jogadores. Teste módulos puros separadamente e integração no Studio.

Referências: https://create.roblox.com/docs/scripting/module e https://luau.org/typecheck
