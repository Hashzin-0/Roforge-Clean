# Quem precisa perceber que alguém entrou?

Uma sala de um museu escurece o HUD de quem passa pela porta; o placar da partida, por outro lado, precisa saber quem ocupa a sala. São perguntas diferentes. A descrição de ZonePlus separa a observação do jogador local, a dos jogadores do servidor e a de peças. Para o primeiro efeito, interessa a posição de uma pessoa naquela tela. Para o segundo, interessa o conjunto de jogadores, não quantas partes de um avatar entraram.

Quando há um observador do jogador local, o método descrito usa uma consulta espacial perto dele e relaciona as peças encontradas às zonas. Já o caminho para os jogadores considera o volume combinado dos personagens e das zonas para escolher de qual lado partir. Zonas compartilham trabalho pelo controlador; a descrição não equivale a testar todas as áreas independentemente a cada quadro.

Ao revisar a cena no Studio, anote qual evento alimenta o efeito e de quem é o estado que muda. Ver o HUD de uma pessoa escurecer confirma uma resposta local; não demonstra que o placar de todos os jogadores ficou correto. Para esse segundo requisito, registre em separado os ocupantes esperados antes e depois da passagem.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Ben Horton e colaboradores do ZonePlus**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 3bb4bdb5e](https://github.com/1ForeverHD/ZonePlus/blob/3bb4bdb5eb0bfef5f3dfa59b40dcd103f850c788/docs/method.md); seções de referência: Detection; LocalPlayer; Players. [Licença da fonte e desta edição: MIT](https://github.com/1ForeverHD/ZonePlus/blob/3bb4bdb5eb0bfef5f3dfa59b40dcd103f850c788/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
