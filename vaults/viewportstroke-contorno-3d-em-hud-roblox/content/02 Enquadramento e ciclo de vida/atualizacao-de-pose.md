# O contorno acompanha uma nova pose ou só a câmera?

Uma tela de equipamentos gira a câmera da prévia e permite trocar a pose do personagem. A documentação da primeira beta põe essas mudanças em categorias diferentes: a biblioteca acompanha o movimento da câmera, trocas de CurrentCamera e mudanças de tamanho do painel; a atualização explícita Refresh é prevista para alterações na pose ou no modelo. Uma órbita fluida em torno de um objeto parado não demonstra que o contorno acompanhe a pose de um avatar.

No teste editorial proposto, altere a câmera sem trocar a pose, depois faça o oposto. Compare os resultados separadamente. Se o contorno acompanha a órbita e não acompanha a nova postura, registre exatamente qual transformação mudou em vez de aumentar a quantidade de cópias. Ao trocar o personagem no painel, confira se o contorno anterior não permanece por trás do novo. O histórico também cita Destroy para encerrar o efeito.

A versão beta documentada pode mudar. Mantenha associada à revisão do modelo a versão da biblioteca que sustentou o resultado. Essa informação ajuda uma pessoa que reproduzir a cena depois, sem sugerir estabilidade que a fonte ainda não declarou.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **walroo e colaboradores do viewportStroke**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 2c9a080f8](https://github.com/walroo/viewportStroke/blob/2c9a080f8ed2b6f6c0175caa398ed3c37c772bdc/CHANGELOG.md); seções de referência: v1.0.0-beta.1 / câmera, Refresh e Destroy. [Licença da fonte e desta edição: MIT](https://github.com/walroo/viewportStroke/blob/2c9a080f8ed2b6f6c0175caa398ed3c37c772bdc/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
