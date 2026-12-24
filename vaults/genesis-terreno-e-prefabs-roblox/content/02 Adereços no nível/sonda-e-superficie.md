# Uma posição amostrada não é um local válido de colocação

Numa galeria subterrânea, cristais devem aparecer em paredes e adereços mais pesados no piso. Genesis primeiro identifica candidatos e depois faz consultas ao terreno para ajustar posições à superfície. Os pontos que não atingem terreno são descartados; a etapa também distingue classes de material e guarda a normal da superfície. Assim, aumentar a quantidade de candidatos não significa aumentar na mesma proporção a quantidade de objetos que ficam na cena.

Para revisar a distribuição, distinga três contagens: candidatos amostrados, superfícies aceitas e ocorrências posicionadas. A configuração de material ou categoria de superfície pode explicar uma ausência de objetos mesmo com muitos candidatos. Se houver cristal no chão quando a intenção era parede, a primeira pergunta é qual superfície foi classificada, não quantas sondas foram sorteadas.

Use uma área pequena de teste com piso, parede e teto identificáveis e observe o contato do modelo com a superfície após o posicionamento. Registre quais categorias aparecem e quais ficaram de fora. Só depois mude o espaçamento ou a preferência por material. O roteiro é uma proposta, não um cenário já executado pelo Roforge.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **triankl3 e colaboradores de Genesis**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão f10df6415](https://github.com/nikolapesevic/genesis/blob/f10df6415d9e7359897bb93af068f07e704b76f4/genesis/generators/Perlin3D.lua); seções de referência: _generateTerrain / amostragem de candidatos; _prepareObjectPoints / determineObjectPoint; _prepareObjectPoints / normal e categoria. [Licença da fonte e desta edição: MIT](https://github.com/nikolapesevic/genesis/blob/f10df6415d9e7359897bb93af068f07e704b76f4/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
