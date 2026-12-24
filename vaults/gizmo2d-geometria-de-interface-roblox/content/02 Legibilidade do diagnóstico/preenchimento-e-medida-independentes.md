# Quando o gizmo encobre o problema que deveria mostrar?

Uma equipe tenta medir se um ícone se aproxima demais do rótulo de um botão. Se o marcador de inspeção é um retângulo sólido por cima dos dois elementos, a captura perde parte da informação. As opções descritas pelos tipos do Gizmo2D separam dimensões, contorno e preenchimento de retângulos e linhas. O rótulo também tem opções próprias de texto e tamanho. Não use o peso do traço como se fizesse parte da largura da interface que está medindo.

Prefira, nesse caso, uma borda legível sem esconder o rótulo. Dê nomes breves às medidas e deixe texto suficiente do produto visível para conferir como ele quebra. Se uma barra diagnóstica vai aparecer em diferentes fundos, revise a legibilidade do contorno e do texto abaixo dela em cada tema; uma cor chamativa por si só não torna a medida mais correta.

Separe a aparência do marcador e as dimensões da região de interação. Se as partes visíveis parecem alinhadas mas o toque não chega ao botão, o próximo passo é conferir a área de interação real do jogo. O gizmo descreve a geometria que você escolheu desenhar; ele não testa qual controle recebeu a ação.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **jaipack17 e colaboradores de Gizmo2D**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 9af0261b6](https://github.com/jaipack17/Gizmo2D/blob/9af0261b6b30fbb3185bc5b3c51139a92a16ebde/src/Types.lua); seções de referência: Tipos Line, Rectangle e Label. [Licença da fonte e desta edição: MIT](https://github.com/jaipack17/Gizmo2D/blob/9af0261b6b30fbb3185bc5b3c51139a92a16ebde/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
