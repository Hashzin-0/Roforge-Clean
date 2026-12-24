# O contorno deve acompanhar a silhueta ou só dar contraste?

Um inventário usa miniaturas 3D sobre cartões com fundos variados. Um contorno externo serve para separar o modelo do fundo; uma borda do cartão, por outro lado, só delimita a interface. O viewportStroke trabalha com geometria no ViewportFrame, atrás do modelo exibido. A documentação descreve dois métodos: Grow aumenta as partes das cópias; Ring desloca cópias sem alterar o desenho da malha. São opções para resultados e custos diferentes.

Para objetos simples, Grow pode dar contraste suficiente. Peças muito delgadas, vazadas ou curvas podem deixar o aumento em volta das partes aparente. Ring acompanha melhor essas formas, mas distribui mais cópias a cada volta e camada. Aumentar resolução para consertar uma única silhueta não precisa ser a regra de toda a grade do catálogo.

Na revisão compare um objeto maciço e um com aberturas. Observe se o contorno mantém os vazios legíveis no tamanho final da miniatura. Avalie as duas opções mantendo modelo, câmera e fundo iguais. Não tome os números de desempenho da documentação como garantia para outro aparelho, número de cartões ou uso de câmera móvel.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **walroo e colaboradores do viewportStroke**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 2c9a080f8](https://github.com/walroo/viewportStroke/blob/2c9a080f8ed2b6f6c0175caa398ed3c37c772bdc/README.md); seções de referência: How it works; Performance; Limits. [Licença da fonte e desta edição: MIT](https://github.com/walroo/viewportStroke/blob/2c9a080f8ed2b6f6c0175caa398ed3c37c772bdc/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
