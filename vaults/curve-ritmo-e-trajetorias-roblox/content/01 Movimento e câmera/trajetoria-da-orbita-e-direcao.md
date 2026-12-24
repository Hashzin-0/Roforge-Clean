# Passar ao lado de um objeto não é o mesmo que olhar para ele

Uma vitrine apresenta uma criatura enquanto a câmera faz parte de uma volta. O arco da biblioteca move a posição por uma rotação fixa em torno de um centro e retorna também a orientação composta a partir do referencial inicial. Isso não escolhe por conta própria o ponto da criatura que a direção artística quer manter enquadrado. O trajeto da câmera e o olhar desejado precisam ser revisados como decisões separadas.

Antes de ajustar a velocidade do clipe, confirme os lados do percurso e o sentido da rotação. Uma câmera pode passar pelos lugares corretos e apontar para fora do cenário se o referencial de partida estiver errado. Inversamente, olhar para o objeto durante todo o percurso não diz se a câmera chegou ao lado que foi desenhado no storyboard. A biblioteca trabalha com orientações, não com seleção automática de alvos de cena.

Para revisar, coloque dois marcos de cena para a trajetória e um marcador provisório no alvo visual. Examine começo, meio e fim. Registre em cada quadro a posição em relação aos marcos e o objeto enquadrado. Esse procedimento evita mascarar um problema de orientação ajustando a posição aleatoriamente.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **davness e colaboradores de Curve**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão e1b5fdcd1](https://github.com/ddavness/curve/blob/e1b5fdcd1de4830b23f331e3ad2e146c01a52343/src/impl/Arc.luau); seções de referência: Arc3:locationAt; Arc3.new; Arc3.banked. [Licença da fonte e desta edição: MIT](https://github.com/ddavness/curve/blob/e1b5fdcd1de4830b23f331e3ad2e146c01a52343/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
