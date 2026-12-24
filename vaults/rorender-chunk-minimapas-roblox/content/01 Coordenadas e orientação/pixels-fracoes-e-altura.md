# A posição normalizada cabe no painel ou só na imagem original?

O mapa do zoológico tem uma versão estreita no HUD e outra larga quando o mapa se abre. A referência do minimapa distingue as coordenadas na imagem completa de frações entre zero e um para um painel ajustado. Também oferece deslocamentos coerentes com a escala usada para montar o conteúdo. Uma conversão de pixels usada como se fosse fração desloca o ponto mesmo que os limites do mundo estejam corretos.

A projeção é de cima e usa X e Z. Dois níveis sobrepostos podem aparecer no mesmo ponto horizontal: a entrada de uma estação e sua passarela são um caso. Ao rever o mapa, anote quando é necessário indicar andar ou altura separadamente, em vez de esperar que a projeção plana faça essa distinção. Pontos fora do recorte também não são automaticamente presos à borda pela conversão usada como referência.

Mostre o mesmo ponto no HUD e na tela ampliada, depois leve a cena a um ponto além do recorte. Observe se esconder o marcador, deixá-lo fora ou usar um indicador de direção é a regra desejada. Essa decisão é da interface, não um efeito do zoom por si só.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Spikers e colaboradores de rorender-chunk**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão e45d21f85](https://github.com/sqikerz/rorender-chunk/blob/e45d21f85d50bc73ef13d9ef7069cf635b195f80/src/minimap.luau); seções de referência: worldToPixel; worldToScale; worldToOffset; pixelToWorld. [Licença da fonte e desta edição: MIT](https://github.com/sqikerz/rorender-chunk/blob/e45d21f85d50bc73ef13d9ef7069cf635b195f80/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
