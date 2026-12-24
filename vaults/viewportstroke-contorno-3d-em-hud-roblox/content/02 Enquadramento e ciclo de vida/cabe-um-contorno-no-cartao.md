# Enquadrar a malha não basta se a margem do contorno fica de fora

Uma peça de coleção é alta e aparece em cartões de larguras diferentes. A biblioteca oferece um auxiliar de enquadramento que recebe a rotação, o campo de visão, a proporção da área e um espaço de margem. Ele devolve um enquadramento, não um novo modelo. A utilidade está em reservar folga antes de desenhar o contorno, em vez de tentar compensar apenas diminuindo a espessura quando as pontas encostam.

O mesmo cartão pode carregar uma peça baixa no próximo clique. Revise nessa ordem: proporção real do painel, margens e posição do contorno depois da mudança. Se o resultado só é legível num cartão quadrado, confira a altura e largura da área mais estreita e use um cenário de comparação em que o ângulo da câmera seja o mesmo.

Registre também a unidade da espessura escolhida. O caso fixo procura espessura em pixels; o caso escalado usa uma fração da menor dimensão do painel. Mudanças de largura podem produzir respostas diferentes nessas duas escolhas sem indicar defeito no encaixe do modelo.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **walroo e colaboradores do viewportStroke**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 2c9a080f8](https://github.com/walroo/viewportStroke/blob/2c9a080f8ed2b6f6c0175caa398ed3c37c772bdc/src/init.luau); seções de referência: Comentários do módulo / fitCamera; fitCamera; StrokeSizingMode. [Licença da fonte e desta edição: MIT](https://github.com/walroo/viewportStroke/blob/2c9a080f8ed2b6f6c0175caa398ed3c37c772bdc/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
