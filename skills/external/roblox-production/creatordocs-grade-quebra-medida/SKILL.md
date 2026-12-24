---
name: creatordocs-grade-quebra-medida
description: "Localiza a largura exata em que uma grade de inventário muda de coluna, separando o tamanho da célula do tamanho do filho."
---

# Diagnóstico de quebra de linha em grades Roblox

## Quando usar

Uma vitrine ou inventário perde uma coluna numa faixa estreita, mas sobra espaço aparente; em outra tela, o cartão parece maior que a célula. Peça a largura útil do pai, as margens internas, os valores reais da grade, o número de itens e as constraints de pelo menos um filho.

## Procedimento

1. Verifique se o layout controla diretamente os irmãos que representam itens. Registre direção de preenchimento, `CellSize`, `CellPadding` e `FillDirectionMaxCells`. Um limite explícito por linha pode impor a quebra quando ainda há espaço; zero deixa a capacidade depender do espaço disponível.
2. Em cópia de teste, use inicialmente dimensões em pixels e cartões uniformes, sem constraints individuais. Para fluxo horizontal, estime a largura útil de N células como N vezes a largura da célula mais N−1 intervalos. Não subtraia duas vezes uma margem que já foi excluída da largura útil. Se a configuração usa escala, converta-a para o tamanho atual do contêiner antes de comparar.
3. Registre `AbsoluteCellCount` em duas larguras vizinhas e confronte `AbsoluteCellSize` com a dimensão realmente desenhada do filho. A dimensão nominal da célula não incorpora escala ou constraints de um filho individual. Reintroduza uma constraint por vez; um cartão com tamanho mínimo maior pode ocupar mais de uma célula.
4. Entregue tabela com largura útil, estimativa, quantidade observada por linha e exceção encontrada. Ajuste o espaçamento, o limite ou a constraint responsável, sem editar manualmente a posição de cada cartão gerenciado pela grade.

## Caso de verificação proposto

Monte pelo menos quatro cartões de 40 px, intervalo horizontal de 8 px, nenhuma margem ou constraint adicional e nenhum limite por linha. Com 136 px úteis, três células cabem; com 135, só duas. Depois imponha limite de dois e confirme que a primeira largura não volta a comportar três cartões na linha. Se o objetivo é manter colunas semânticas fixas de uma tabela, recomende revisar a escolha do layout, não este cálculo.

## Origem e escopo

Consulte [fontes e mudanças](SOURCE.md) e a [licença](LICENSE.txt). Procedimento documental, sem ferramenta, instalação ou permissão de execução. O caso é proposto para verificação pelo desenvolvedor, não um resultado de Studio.
