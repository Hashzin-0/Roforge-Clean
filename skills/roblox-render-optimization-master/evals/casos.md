# Casos de coordenação

1. Móvel deixa a câmera e segue projetando sombra: nenhum desenho direto; sombra e colisão continuam.
2. Câmera volta durante carregamento de um proxy: a cena usa uma variante pronta sem mostrar um vazio.
3. A ponta permanece visível e o centro sai da tela: não descartar o objeto inteiro.
4. Oclusão já cortou metade dos objetos e LOD promete 50% na mesma parte: não somar ganhos; medir D.
5. Duas câmeras, uma próxima e outra distante: representações divergentes sem mudar o objeto canônico.
6. No mesmo ponto, zoom aumenta o tamanho aparente: nível de detalhe volta sem exigir deslocamento.
7. O p95 de D regride embora a contagem teórica caia: não promover D.
