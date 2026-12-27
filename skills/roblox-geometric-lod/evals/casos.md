# Casos de avaliação

1. Porta de 2.000 triângulos com meta de 0,01%: rejeitar meta absoluta, definir mínimo visual e testar o proxy.
2. Prédio longe ainda ocupa metade da tela: usar tamanho projetado, não reduzir só por ultrapassar uma distância.
3. Câmera oscila no limiar: exigir dois limiares, sem alternância a cada quadro.
4. Variante precisa mudar o colisor para encaixar: rejeitar; corrigir pivô e tamanho apenas da representação.
5. Menos triângulos e mais draw calls, sem melhora de p95: não promover.
6. Roblox nativo já está dentro do orçamento: manter o nativo.
7. Diminuir polígonos no original antes de guardar a referência: preservar LOD0 e contar todas as cópias com a mesma triangulação.
