---
name: creatordocs-ux-busca-rascunho-confirmar-multientrada
description: "Defina estados claros de rascunho e busca aplicada para teclado físico, teclado virtual e controle sem duplicar envios."
---

# Manter busca de catálogo editável sem disparar ao perder foco

Num catálogo de sementes, a pessoa digita “abó”, fecha o teclado só para ver a tela e o jogo faz uma busca involuntária. No console, o botão de retorno envia duas vezes. Especifique a operação única antes de acoplar pistas visuais ou repassar o fluxo ao desenvolvimento.

1. Desenhe no painel um estado inicial (“Busca aplicada: couve”), um **rascunho** editável e uma ação visível “Buscar”. O texto digitado pertence ao rascunho até confirmação; o filtro aplicado fica estável enquanto se edita. Coloque o resumo da busca perto dos resultados para que a pessoa saiba qual estado está vendo.
2. Desabilite ClearTextOnFocus na bancada se a edição deve preservar o texto. Decida explicitamente: tocar fora ou recolher o teclado preserva rascunho sem aplicar; botão “Cancelar edição”, se existir, restaura o termo aplicado sem executar consulta. Diferencie esse botão do comando explícito de limpar filtros.
3. Planeje testes de teclado físico e virtual. **FocusLost** pode acontecer sem intenção de buscar; o parâmetro de Enter não deve ser confundido com qualquer perda de foco. No móvel/console existe ReturnPressedFromOnScreenKeyboard. A mesma ação física pode produzir mais de um sinal observável: exija **uma confirmação**, não uma operação por evento. Use ShowNativeInput como variável de bancada, sem presumir que todos os dispositivos apresentem o mesmo teclado ou sinal.
4. Faça a matriz em três modos. Teclado: editar, clicar fora e confirmar explicitamente. Toque: editar, recolher teclado, reabrir sem perda e acionar Buscar. Controle: entrar no campo, editar em teclado virtual e retornar ao fluxo de resultados. Capture estado do rascunho, termo aplicado, contagem de consultas aceitas e foco visível após o retorno. Não exija que o jogador toque numa área que não consegue alcançar pelo controle.
5. Aceite: fechar ou reabrir não muda o termo aplicado; confirmar muda uma única vez; resultado orienta o recolhimento do teclado e “sem resultados” oferece ação simples para continuar corrigindo. Se houver carregamento, mantenha claro se o último pedido segue pendente sem apagar edições posteriores. Nenhuma implementação de runtime acompanha a ficha.
