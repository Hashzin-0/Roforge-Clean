# O NPC atravessou a porta ou apenas seu acessório?

Um NPC entrega uma encomenda em uma área de recepção. A escolha do objeto observado faz parte da regra de jogo. A API de ZonePlus permite rastrear uma BasePart ou um personagem/NPC modelado com Humanoid e HumanoidRootPart. Rastrear a caixa que o NPC carrega não expressa a mesma regra que rastrear o personagem: a caixa pode tocar a área e o personagem permanecer do lado de fora.

Para acompanhar mudanças sucessivas de presença, a documentação combina o cadastro do item com eventos de entrada e saída. Para esperar uma única condição, há operações que chamam a função imediatamente se o objeto já está dentro ou já está fora. Portanto, receber uma notificação assim que o observador foi criado não prova que houve deslocamento naquele instante.

Um roteiro de revisão distingue três cenas: o NPC começa dentro; ele chega depois; ele é removido enquanto está sendo observado. A fonte registra que destruir o item ou deixá-lo sem pai encerra seu rastreamento. Se a lógica precisa registrar uma entrega concluída, especifique separadamente que evidência de jogo vale para isso. O desaparecimento do modelo sozinho não é essa evidência.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Ben Horton e colaboradores do ZonePlus**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 3bb4bdb5e](https://github.com/1ForeverHD/ZonePlus/blob/3bb4bdb5eb0bfef5f3dfa59b40dcd103f850c788/docs/api/zone.md); seções de referência: trackItem; untrackItem; onItemEnter; onItemExit. [Licença da fonte e desta edição: MIT](https://github.com/1ForeverHD/ZonePlus/blob/3bb4bdb5eb0bfef5f3dfa59b40dcd103f850c788/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
