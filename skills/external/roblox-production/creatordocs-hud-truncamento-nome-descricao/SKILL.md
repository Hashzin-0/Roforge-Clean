---
name: creatordocs-hud-truncamento-nome-descricao
description: "Monte uma etiqueta de uma linha com modos explícitos de truncamento e mantenha o valor e o nome inteiro acessíveis em outros campos."
---

# Encurtar nomes longos de itens sem sumir com a informação essencial

Num mercado Roblox, a ficha do item tem uma linha de nome e um campo de preço. A ação do jogador não pode depender de ler os últimos caracteres escondidos na linha. Compare políticas de truncamento sem perder legibilidade nem alterar a fonte guardada.

1. Use dois TextLabels independentes: nome e preço. Reserve espaço próprio para o preço e um painel ou linha secundária de **detalhes com nome integral** alcançável também por teclado, controle e toque, sem depender de hover. Se identificadores diferirem apenas no final, preserve um identificador curto e inequívoco em outro campo.
2. Na bancada, mantenha a largura do nome controlada, **TextScaled desligado** e TextWrapped desligado. Não deixe AutomaticSize ampliar o nome neste experimento. Use a mesma fonte no tamanho de produção; ligando TextScaled, TextSize deixa de ser o controle e a quebra é habilitada, o que muda duas variáveis de uma vez.
3. Monte três cópias com o mesmo nome sintético, como “Luminária de cristalinossensores”. Ajuste a largura até o limite cair em meio à última palavra, deixando espaço para reticências. Compare None, **AtEnd e SplitWord**. None não aplica reticências por truncamento. AtEnd tenta respeitar a fronteira da palavra; SplitWord pode mostrar parte da palavra. Capture o resultado real da fonte escolhida, sem declarar a contagem exata de letras antes de medir.
4. Repita com um nome curto (não deve truncar) e uma localização com nome longo, com acentos ou caracteres combinados, mantendo a string fonte intacta. Não corte a string em bytes para imitar a renderização. Compare TextFits, TextBounds e os pixels como evidências, lembrando que a quebra e a escala também afetam o encaixe. Uma única flag não é substituto para conferir qual informação permaneceu visível.
5. Entregue largura efetiva, fonte, texto fonte, modo e captura, mais um teste de acesso aos detalhes em cada método de entrada. Em títulos críticos sem alternativa aceitável, permita mais espaço ou reorganize a ficha em vez de autorizar perda do nome.
