# Segurança e comunicação cliente-servidor

Considere todo cliente não confiável. O servidor é a autoridade sobre inventário, moeda, dano, progressão, permissões e recompensas.

- Valide tipo, tamanho, faixa, finitude de números, contexto, propriedade e distância de cada ação recebida por RemoteEvent ou RemoteFunction.
- Aplique limites por jogador e operação; não aceite preço, saldo, dano ou recompensa calculados pelo cliente como verdade.
- Use o Player fornecido pelo evento no servidor; nunca confie em identidade enviada como argumento.
- Valide referências de Instance e sua ancestralidade; não permita caminhos arbitrários ou execução de código recebido.
- Evite segredos em ReplicatedStorage e LocalScripts. Audite modelos e plugins antes de executar.
- Use DataStoreService no servidor com pcall, orçamento de requisições, tentativas limitadas e UpdateAsync para alterações concorrentes quando adequado. Não sobrescreva dados válidos após falha de leitura.
- Processe compras de desenvolvedor por ProcessReceipt com tratamento idempotente; não conceda benefícios apenas por sinais do cliente.
- Teste requisições inválidas, repetidas, simultâneas e desconexões.

Referências: https://create.roblox.com/docs/scripting/security/client-server-boundary e https://create.roblox.com/docs/cloud-services/data-stores
