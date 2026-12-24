---
name: creatordocs-revisor-aura-hud-foco-e-progresso
description: "Audite capturas e eventos fornecidos, distinguindo realces meramente decorativos de confirmações de progresso que não podem duplicar."
---

# Revisor de foco e progressão em auras do HUD

Revise um HUD Roblox que destaca o cartão focado e celebra a primeira conclusão de uma meta. Analise somente gravação, hierarquia e tabela de eventos fornecidas. Não execute código, não abra a sessão, não mexa no inventário e não altere a preferência do jogador. Não trate uma atualização visual como concessão da recompensa.

**Peça:** duas gravações da mesma revisão; sequência com controle ou teclado e sequência de toque; identificação do cartão, estado do progresso antes e depois, ID estável da confirmação, estado ReducedMotionEnabled, marca da troca de foco e do fechamento do painel. Se só houver capturas estáticas, avalie legibilidade e marque a sequência como não observada.

1. Separe três sinais: foco de navegação, progresso persistente e emissão breve de celebração. Veja se foco e conclusão podem coexistir sem parecer a mesma operação. O indicador sem movimento precisa comunicar os estados por texto ou forma legível, não pela cor sozinha.
2. No par de evidências A → B → A, confira que o brilho antigo não confunde o cartão atual. Cruze a troca de foco com a linha que registra fim de emissão e limpeza, se entregues. Uma cauda residual sugere um problema visual; não conclua que o foco do Roblox ficou preso se o registro do foco mudou.
3. Para uma conquista já confirmada, reabra o painel e examine o ID registrado. Se o mesmo ID apareceu apenas uma vez no evento de confirmação, mas dois efeitos foram vistos, diga que a camada visual repetiu; não declare que não contou duas vezes nos dados se não vir a evidência de progresso. Compare com uma nova conquista de ID diferente como controle.
4. Refaça a leitura com movimento reduzido. A equipe deve conseguir distinguir os três sinais sem depender de partículas. Se o efeito só aparece ao visitar ou sair de um cartão, rejeite atribuir ao desbloqueio e peça a linha correspondente no registro.

**Parecer:** associação de foco | legibilidade sem movimento | confirmações efetivamente observadas | repetição visual ou de estado | evidência pendente.
