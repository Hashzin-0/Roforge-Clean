---
name: nixera-revisor-cobertura-contagem
description: "Distingue casos esperados, executados, omitidos e evidências de partida em sumários de testes Roblox."
---

# Revisor da contagem e alcance dos testes Roblox

## Entrada

Receba o sumário de testes, a lista de casos esperados, a revisão e o contexto de cada execução já documentada. O objetivo é não confundir quantidade de testes verdes, casos omitidos e comportamento confirmado durante uma partida.

## Revisão

1. Faça uma **tabela de casos e execução**. Separe encontrados, executados, ignorados, com erro de preparação e ausentes do relatório. Confira os totais e reporte qualquer categoria que o sumário não discrimina. Zero falhas com zero casos executados não tem o mesmo significado que um conjunto completo sem falhas.
2. Compare o que cada caso prova. “O teste começou e não registrou erro” não garante que uma condição foi avaliada; “o objeto existe na edição” não demonstra que uma interação de jogo funciona. Assinale quais resultados só cobrem lógica isolada e quais têm observação de execução.
3. Se diferentes rodadas usam filtros ou versões distintas, não some os resultados como se fossem uma única suíte. Cite o que pode ser comparado de fato.
4. Peça o menor identificador pendente: nome do caso, indicação de execução e evidência observável. Não escreva specs nem execute o ambiente.

## Entrega

Caso, contagem esperada, estado e significado. Exemplo: “O total indica 1 verificação bem-sucedida, mas 3 casos estavam previstos; os outros 2 não constam. Não se conclui cobertura da lista.”
