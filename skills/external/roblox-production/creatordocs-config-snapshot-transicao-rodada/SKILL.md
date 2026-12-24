---
name: creatordocs-config-snapshot-transicao-rodada
description: "Aplica regras globais validadas na fronteira da rodada, separando snapshots por jogador e mantendo o último estado utilizável."
---

# Snapshot de ajustes na transição de rodada

## Quando usar

Mudanças de experiência precisam entrar entre rodadas, sem alterar as regras dos jogadores que já começaram uma partida. O procedimento trata publicação como operação separada; não altera servidor real nem inscreve participantes em experimento.

## Procedimento

1. Separe regras compartilhadas de preferências e experimentos. Recupere regras comuns com `GetConfigAsync()` do servidor; `GetConfigForPlayerAsync()` serve para valores segmentados, não para escolher a regra comum usando o primeiro jogador conectado. Não transfira a autoridade do modo ao cliente: replique apenas a versão e os campos que a interface precisa mostrar.
2. Enumere chaves, tipos, limites e invariantes cruzadas. Por exemplo, duração de rodada deve ser positiva e sua janela de aviso menor que a duração. Defina defaults seguros e uma cópia aprovada em memória. Erro de primeira leitura não deve criar estado parcial.
3. Trate `UpdateAvailable` como indicação de que há dados novos, não como ordem para aplicar. No ponto de transição, faça um refresh por vez. Leia e valide todas as chaves relacionadas antes de trocar o conjunto em uma etapa. Se a leitura ceder execução, bloqueie o início da rodada até finalizar ou use o conjunto anterior inteiro. A rodada iniciada guarda o conjunto local que recebeu.
4. Em falha, não publique metade de um lote. Conserve a última versão válida, omitindo valores privados de logs. Coloque limite no tempo de espera da transição. Se um aviso chega durante a leitura, deixe outro refresh pendente para a fronteira seguinte; evite rodadas presas em loop de atualizações.
5. Teste primeiro com override em servidor de teste. Registre origem (default, versão anterior ou nova), identificador da rodada e motivo de rejeição. Quando acabar, remova o override e confira que a regra base voltou no próximo início. Não altere as chaves e grupos de um experimento em andamento sem o procedimento autorizado.

## Caso de verificação proposto

Rodada 8 usa duração=90 e aviso=15. Chega duração=60/aviso=10 durante a partida; a rodada 8 continua 90/15 e a 9 recebe 60/10. Depois simule duração=5/aviso=10, refresh que não conclui e restart sem conexão. Esperado: rejeição do par incoerente; nenhuma regra nova pela metade; fallback explícito e mesmos valores para todos na mesma rodada.
