# Pincéis inteligentes no editor das Engines

- **Pena, folha e outros ornamentos avulsos:** um elemento por clique/toque; arraste para orientar sem multiplicar. A pena tem haste afilada, bordas assimétricas e filamentos detalhados. Imagens importadas também usam um carimbo por gesto.
- **Corrente:** escolha Oval, Alongada, Grumet, Náutica ou Losango e arraste o percurso. O motor distribui elos por distância ao longo do caminho e projeta elos em planos alternados. Em cada cruzamento, a profundidade da geometria define o que fica na frente, alternando entre passar por cima e por baixo.
- **Corda, costura, fita, renda e circuito:** seguem o caminho, cada um com sua própria geometria. O raio ramifica a partir do traço.
- **Pintura e texturas:** traços lisos usam geometria contínua com pressão da caneta. Lápis, marcador, nanquim e óleo têm larguras/acabamentos próprios; giz, aquarela, grama e outras texturas ainda usam carimbos por distância, com dispersão ajustável.
- **Padrões:** arraste a área para preencher; grade, halftone, escamas, pontilhado e rachadura não acumulam blocos de textura sobre o mesmo ponto.
- **Variações:** a seleção começa em uma única variação. O automático pode escolher entre várias no começo de cada gesto. Só texturas oferecem alternância por carimbo. Uma corrente nunca mistura formatos no meio do traço.
- O resultado é armazenado como PNG transparente recortado, como os traços anteriores. Elementos existentes não são reescritos; o novo comportamento se aplica a novos gestos.
