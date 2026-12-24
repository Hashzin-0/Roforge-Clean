# O mapa pulou ao trocar a resolução, mas o jogador não se moveu?

Para uma vista geral de uma ilha, talvez bastem poucos blocos de imagem. Para o zoom, pode ser necessário usar mais blocos detalhados. A documentação descreve níveis com escalas distintas que compartilham a origem do mapa base. Os tamanhos e posições das peças são medidos no nível em que foram gerados. Converter essas medidas para a mesma referência mantém as margens e marcos registrados na troca.

Não exija que todas as peças da borda tenham a mesma dimensão que as do meio. Dependendo da geração, uma peça final pode seguir seu tamanho real. Também não trate células transparentes ausentes como áreas não exploradas sem que esse seja o desenho do jogo. A decoração de fundo e os dados de navegação são coisas diferentes.

Escolha um par de marcos e acompanhe seu lugar ao atravessar cada ponto de zoom. Se eles se deslocam juntos enquanto o jogador permanece no mesmo ponto, compare origem e escala dos níveis antes da posição do marcador. Avalie o custo pelos elementos necessários para a vista atual, sem contar a mesma arte reduzida como novo mapa.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Spikers e colaboradores de rorender-chunk**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão e45d21f85](https://github.com/sqikerz/rorender-chunk/blob/e45d21f85d50bc73ef13d9ef7069cf635b195f80/README.md); seções de referência: Zoomed-out levels; Alinhamento dos níveis e dimensões das bordas. [Licença da fonte e desta edição: MIT](https://github.com/sqikerz/rorender-chunk/blob/e45d21f85d50bc73ef13d9ef7069cf635b195f80/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
