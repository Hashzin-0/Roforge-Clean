# Pausa altera o equilíbrio do jogo, não o volume escolhido pela pessoa

Em uma corrida, o menu de pausa deve deixar a música em segundo plano. Outra opção permite que o usuário reduza a música em todas as partidas. O exemplo de Orchestra separa o ganho decidido por presets da regulagem pessoal do canal. O primeiro atende ao contexto de jogo; a segunda continua valendo quando o contexto muda.

Pense em três estados: a música antes da pausa, mais baixa enquanto o menu fica aberto e de volta ao nível apropriado quando o menu fecha. Se a pausa escreve diretamente na preferência de volume, ela altera algo que a pessoa não pediu. O projeto também diferencia ajustes da categoria Música e ajustes de saída geral, o que evita abaixar sons de interface e ambiente por engano.

Uma revisão proposta é comparar uma pessoa que reduziu a música com outra que não mexeu no controle. Para ambas, entrar no menu deve mudar a apresentação temporária. Ao voltar, a diferença entre as preferências deve permanecer. Os presets descritos fazem parte de uma API em desenvolvimento; esta nota não presume que a mesma sintaxe funcionará em todas as versões.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Juriaan G. e colaboradores de Orchestra**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 34dd063b1](https://github.com/JuriaanGregor/Orchestra/blob/34dd063b154f381dd302689275950a476d38a675/README.md); seções de referência: Getting started; Presets / trims; Presets / snapshots. [Licença da fonte e desta edição: MIT](https://github.com/JuriaanGregor/Orchestra/blob/34dd063b154f381dd302689275950a476d38a675/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
