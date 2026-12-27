# Medição A/B

A é a revisão com comportamento nativo, B muda uma única hipótese visual. Fixe cena, posição inicial, aparelho, modo gráfico e limite de quadros. Use uma rota repetível de câmera que inclua frente/lateral/trás, movimento rápido, aproximação, áreas abertas e fechadas. Grave a rota ou descreva os pontos e tempos para reproduzir.

1. Aqueça as duas versões até estabilizar; mantenha qualidade e resolução iguais. Em celular físico, monitore temperatura/energia; pause e repita se houver queda térmica ou mudanças de qualidade.
2. Alterne a ordem dos testes (AB e BA) em pelo menos três pares. Separe carregamento inicial de trecho estável. Anote Duração e contagem de amostras.
3. Registre p50/p95/p99 de tempo de quadro, contagem de quadros além do orçamento escolhido (16,67 ms para 60 Hz ou 33,33 ms para 30 Hz), chamadas de desenho quando disponíveis, e tarefas CPU/GPU responsáveis pela variação. Render Stats e Performance Stats complementam o MicroProfiler; FPS médio sozinho não basta.
4. No aparelho, abra Settings → MicroProfiler. Se o cliente expuser o servidor do dump, abra IP e porta de uma máquina na mesma rede e guarde a captura localmente. Remova dados privados antes de compartilhá-la; não peça tokens.
5. Compare os pares antes de promover. Não conclua ganho quando a diferença fica dentro da variabilidade ou só troca custo de GPU por CPU. Não trate teste em Studio ou emulação como benchmark em celular físico.

Fontes: [MicroProfiler](https://create.roblox.com/docs/performance-optimization/microprofiler), [Identificar problemas](https://create.roblox.com/docs/performance-optimization/identify), [Renderização](https://create.roblox.com/docs/performance-optimization/improve#rendering).
