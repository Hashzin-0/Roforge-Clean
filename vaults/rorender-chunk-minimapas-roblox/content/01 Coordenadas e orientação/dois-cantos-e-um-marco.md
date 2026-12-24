# O minimapa parece certo, mas desloca a estação?

Uma linha de trens tem duas estações perto das bordas de um minimapa. Uma aparece na posição esperada e a outra fica alguns ícones deslocada. O processo de calibração associa o retângulo desenhado na imagem à extensão do mundo que foi renderizada. Um ponto perto do centro pode coincidir mesmo quando a escala ou o sentido de um eixo está errado.

Use marcos reconhecíveis em lados opostos do desenho ao revisar: uma estação e uma praça funcionam melhor que repetir duas observações muito próximas. Distinga onde o recorte começou no mundo de onde o painel foi colocado na tela. Alterar a posição do painel move todos os elementos juntos; ajustar a relação entre mundo e imagem muda onde os marcadores caem ao longo do desenho.

Se o mapa mostra norte voltado para outro lado, registre a orientação junto do recorte. Verifique pelo menos um ponto afastado do centro e outro no lado inverso antes de considerar a calibração pronta. O cofre explica o raciocínio e não executa a ferramenta, renderiza o mapa ou publica imagens.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Spikers e colaboradores de rorender-chunk**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão e45d21f85](https://github.com/sqikerz/rorender-chunk/blob/e45d21f85d50bc73ef13d9ef7069cf635b195f80/src/calibrate.rs); seções de referência: Calibração da região e atualização do manifesto; Localização de pontos para conferência. [Licença da fonte e desta edição: MIT](https://github.com/sqikerz/rorender-chunk/blob/e45d21f85d50bc73ef13d9ef7069cf635b195f80/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
