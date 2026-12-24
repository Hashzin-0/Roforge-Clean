# A lista cresceu ou só diminuiu a janela do Studio?

Um editor de sons acrescenta uma seção de prévias quando o usuário escolhe uma fonte. O painel também pode encolher se for encaixado numa coluna. Esses eventos não são a mesma coisa: mudam respectivamente a altura do conteúdo e a área que cabe na janela. O StudioWidgets observa a altura medida pelo layout e a altura absoluta da área de rolagem, recalculando o espaço disponível para rolar.

O exemplo calcula o alcance do canvas a partir da altura real de conteúdo e compara as duas alturas para decidir se exibe o fundo da barra de rolagem. Um painel que conheça apenas quantos controles foram criados pode errar quando um título quebra em duas linhas ou quando outra seção é recolhida. Uma barra visível também não demonstra que o último controle está acessível.

Num roteiro de revisão, comece com uma seção curta, encaixe o painel numa altura menor, acrescente uma seção e role até o último controle. Retire a seção e confirme que a rolagem remanescente não deixa um espaço inacessível. São casos sugeridos para um novo plugin; nenhum trecho da biblioteca é executado por este cofre.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Corporation e colaboradores de StudioWidgets**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão c2be29292](https://github.com/Roblox/StudioWidgets/blob/c2be29292d3035b1d99e0d2b360d9594df97e9fc/src/VerticalScrollingFrame.lua); seções de referência: Conexões para AbsoluteSize e AbsoluteContentSize; _updateScrollingFrameCanvas; _updateScrollbarBackingVisibility. [Licença da fonte e desta edição: Apache-2.0](https://github.com/Roblox/StudioWidgets/blob/c2be29292d3035b1d99e0d2b360d9594df97e9fc/LICENSE). Cópia integral no arquivo `LICENCA-Apache-2.0.txt`.

[[00 Start Here/Home|Índice da coleção]]
