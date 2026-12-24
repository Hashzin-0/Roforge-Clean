# A célula ficou alinhada, mas o objeto ficou parcialmente embutido?

Uma vitrine de proporções retangulares se ajusta ao piso quando voltada para a entrada, mas parece atravessar a parede ao ser girada. O código de LibreGrid distingue a posição de contato da superfície e o deslocamento necessário para afastar o objeto ao longo da normal. Usa o tamanho da peça ou as extensões do modelo como informação de posicionamento e calcula o alinhamento com a rotação solicitada. Estar alinhado pelo centro não descreve sozinho onde o lado mais largo termina.

Há também diferença entre arredondar a translação para a grade e alterar a rotação do objeto. A função de arredondamento mantém a orientação e ajusta a posição. Se a vitrine muda de lado, revise as dimensões depois do giro e o tipo de face antes de fazer uma correção visual compensatória. A consulta à superfície não é um teste completo de colisão com todos os outros móveis.

Para diagnóstico, compare a mesma vitrine em duas orientações junto a uma parede. Marque centro e extensão visível da peça. Confira se o problema vem da medida do modelo, da orientação sobre a face ou da regra de aceitação que o jogo ainda precisa implementar.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **hazel e colaboradores de LibreGrid**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão ded6e9370](https://github.com/completelyhazel/LibreGrid/blob/ded6e9370f209342169b2def4d7b3a780bf1b40e/src/LibreGrid.luau); seções de referência: Main; NormalOffset; RoundCFrame. [Licença da fonte e desta edição: MIT](https://github.com/completelyhazel/LibreGrid/blob/ded6e9370f209342169b2def4d7b3a780bf1b40e/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
