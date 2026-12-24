---
name: aronov-npc-navegacao-recuperacao-review
description: "Distingue rota bloqueada, resultado atrasado e falha de movimento em NPCs."
---

# Revisor de recuperação de navegação de NPC no Roblox

Receba a especificação do comportamento do NPC, a visualização da malha de navegação e um recorte do log de desenvolvimento. Extraia estado do NPC, versão da rota, origem, alvo, próximo waypoint, índice bloqueado e resultado da última computação. Separe intenção, planejamento e execução de movimento. Não implemente a árvore de comportamento e não ajuste a dificuldade.

1. Compare a geometria visível, as dimensões do agente, o tipo de movimento esperado e o caminho registrado. Se não há caminho desde o primeiro cálculo, não trate o caso como bloqueio posterior.
2. Compare a versão da rota do evento com a rota ativa. Ignore, no diagnóstico da rota atual, notificações de uma versão antiga e bloqueios atrás do próximo waypoint. Quando o bloqueio está à frente na rota ativa, procure cancelamento ou replanejamento registrado e limite de tentativas.
3. Diferencie caminho encontrado de deslocamento efetivo: registre chegada, tempo excedido ou parada do controlador. Se o alvo mudou entre o pedido e o resultado, confira qual intenção o resultado pode satisfazer. Não invente uma ordem global entre relógios de cliente e servidor.
4. Use a documentação de Pathfinding e compare streaming ligado/desligado em uma sessão privada, apenas como teste a propor. Não presuma que ver um objeto no cliente significa que o controlador viu o mesmo conjunto de instâncias.

Fixture hipotética: rota 12 está ativa, próximo waypoint 5. Um bloqueio no waypoint 2 da rota 12 não pede recálculo; um bloqueio no 6 da rota 11 é obsoleto; no 6 da rota 12 exige evidência de recuperação. Sem log do próximo passo, reporte “recuperação não observada”, não “falha comprovada”.

Entregue tabela por hipótese com evidência, lacuna e teste manual mínimo. Não rode a experiência, não instale ferramentas e não escreva código.
