# No arquivo final, confira o tempo e a árvore separadamente

O editor exporta dados em uma KeyframeSequence nativa. Para o R6 clássico, o arquivo contém poses nomeadas de acordo com as partes do corpo sob a raiz e o tronco. A implementação serializa o tempo em segundos e representa a escolha de repetição separadamente. Um arquivo com muitas poses não é por isso um conjunto de animações nem dá ao personagem membros adicionais.

Em uma revisão, conte sequências e quadros em separado. Examine a hierarquia, o primeiro e o último tempo e a propriedade de repetição. Para um gesto curto que apenas inclina a cabeça, confirme o canal da cabeça no tronco e procure translado involuntário na raiz. Um arquivo válido como XML pode continuar incompatível com o modelo de destino se a árvore usar nomes diferentes dos que existem no R6 do projeto.

Para distinguir checagem estrutural e reprodução, registre o que foi observado no arquivo e o que precisa aparecer no Animation Editor com um boneco R6 verdadeiro. O pacote documental não contém o JavaScript do exportador, a interface web, modelos nem scripts de Roblox.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **animeyeeter123 e colaboradores de RigFlip**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 7e2a74494](https://github.com/animeyeeter123/r6-flipbook/blob/7e2a74494f5e70941a2fc8076ea676286d5e6aef/app.js); seções de referência: Definição de rig R6; buildRbxmx / nomes e árvore de Pose; buildRbxmx / Time e Loop. [Licença da fonte e desta edição: MIT](https://github.com/animeyeeter123/r6-flipbook/blob/7e2a74494f5e70941a2fc8076ea676286d5e6aef/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
