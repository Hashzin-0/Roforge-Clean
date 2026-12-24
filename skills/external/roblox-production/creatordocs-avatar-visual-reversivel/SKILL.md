---
name: creatordocs-avatar-visual-reversivel
description: Aplica visual temporário sem perder a descrição-base, com controle de personagem ativo e reversão verificável.
---

# Aparência reversível de avatar Roblox

Use quando o jogador veste um uniforme, entra numa rodada com visual especial ou testa uma roupa temporária. Não substitui design visual de personagens, UGC ou animação.

### Separe descrição-base e visual temporário

1. Selecione o Humanoid do personagem ativo. Capture a descrição originalmente aplicada com GetAppliedDescription e mantenha sua cópia separada. Se o projeto também adiciona objetos de aparência manualmente, registre quem os controla: a descrição pode não refletir edições diretas fora do sistema.
2. Clone a descrição-base para cada tentativa. Mude só os campos pedidos. Para roupas em camadas, obtenha e atualize a lista com GetAccessories e SetAccessories, preservando ordem e tipos dos itens não alterados. Não edite a serialização JSON interna de acessórios.
3. Aplique no servidor com ApplyDescriptionAsync e trate a operação como assíncrona. Restrinja visuais a uma seleção aprovada pelo jogo; a interface pede um identificador de preset, não uma lista arbitrária de assets ou o personagem de outro jogador.
4. Registre a versão da tentativa e a identidade do personagem. Se houver respawn ou outra seleção enquanto a chamada está em andamento, não atualize o estado visual da interface com um resultado velho. Guarde a decisão sobre reaplicar o uniforme após respawn ou começar com o visual normal.
5. Ao sair do modo temporário, aplique a cópia da descrição-base ao personagem apropriado. Se o projeto mistura alterações diretas e descrições, revise o fluxo e considere reset de descrição somente se for intencional reaplicar o conjunto completo.

### Critério de aceite

Prove que trocar A→B→original conserva os acessórios não incluídos no preset. Teste falha de asset, duas trocas seguidas e respawn durante uma tentativa. Teste R15 e o fallback do R6 se suportado. Mostre sintomas separadamente: atraso de aplicação não é quebra da ordem de roupa. Não execute publicação ou importação automática a partir desta ficha.
