# O ícone está em foco ou a tela já foi aberta?

Na barra de um simulador de parque, o ícone Mapa muda ao aparecer sob o cursor. Quem navega por controle também pode destacar o ícone sem abrir o mapa; no toque, a fonte descreve um gesto de pressão prolongada para visualização. O estado Viewing representa esse destaque. Selected e Deselected expressam outra coisa: a seleção do ícone. Use uma aparência diferente para não fazer os dois estados parecerem a mesma confirmação.

A documentação explica que os visuais herdam valores. Selected conserva propriedades de Deselected que não redefine. Viewing sobrepõe mudanças tanto ao visual selecionado quanto ao não selecionado. Assim, se o mapa aberto ganha preenchimento e o foco só deveria acender uma borda, não redefina o mesmo preenchimento no destaque por engano.

No Studio, proponha quatro imagens de revisão: foco inicial, mapa aberto, foco sobre o mapa já aberto e saída do foco. A segunda e a terceira continuam indicando o mapa aberto. Verifique a ação com mouse, toque e controle; não trate a reprodução por mouse como validação dos outros modos.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Ben Horton (ForeverHD), HD Admin e colaboradores do TopbarPlus**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 664958f0c](https://github.com/1ForeverHD/TopbarPlus/blob/664958f0c74b9932bf50a866f245ebdb25c61f1a/docs/index.md); seções de referência: States; About. [Licença da fonte e desta edição: MPL-2.0 + crédito TopbarPlus](https://github.com/1ForeverHD/TopbarPlus/blob/664958f0c74b9932bf50a866f245ebdb25c61f1a/LICENSE). Cópia integral no arquivo `LICENCA-MPL-2.0-e-credito-TopbarPlus.txt`. **Crédito: TopbarPlus, por Ben Horton (ForeverHD), HD Admin e colaboradores.** A licença upstream menciona manter o módulo Attribute intacto ou dar crédito na descrição da experiência (ou no tópico vinculado). Esta coleção inclui o crédito e não embute o módulo.

[[00 Start Here/Home|Índice da coleção]]
