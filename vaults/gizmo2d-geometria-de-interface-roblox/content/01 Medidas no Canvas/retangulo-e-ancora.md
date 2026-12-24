# O marcador mede o centro ou o canto do card?

Um card do catálogo parece deslocado depois que o painel fica mais estreito. Antes de reajustar espaçamento, compare os referenciais. No Gizmo2D, o retângulo aplica uma posição com deslocamentos relativos ao contêiner e a escolha de modo distingue a âncora no centro da âncora no canto. Mesmos números sob âncoras diferentes desenham retângulos diferentes.

Registre qual contêiner participa da medida e qual ponto da figura deveria coincidir com a posição anotada. Um marcador montado no painel interno não usa automaticamente a mesma origem de uma camada geral da tela. Se os dois recortes parecem certos sozinhos mas diferentes juntos, compare primeiro a referência usada para posicionar os dois.

Como revisão, coloque um marcador para o ponto esperado e trace uma caixa com a âncora declarada. Repita no layout estreito. Se a diferença muda proporcionalmente à largura do retângulo, verifique a âncora antes de compensar com deslocamentos permanentes. A medida de diagnóstico é independente do ajuste que será feito no layout final.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **jaipack17 e colaboradores de Gizmo2D**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 9af0261b6](https://github.com/jaipack17/Gizmo2D/blob/9af0261b6b30fbb3185bc5b3c51139a92a16ebde/src/Gizmo.lua); seções de referência: Rectangle; Line; Point. [Licença da fonte e desta edição: MIT](https://github.com/jaipack17/Gizmo2D/blob/9af0261b6b30fbb3185bc5b3c51139a92a16ebde/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
