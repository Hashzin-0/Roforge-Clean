# Fontes dos títulos da homepage

O efeito usa três alfabetos locais derivados das prévias JPEG fornecidas nos arquivos abaixo. Os contornos são aproximados por vetorização das prévias, com maiúsculas compartilhadas pelas minúsculas e acentos compostos para português.

- `font-japan-style-vector-asian-type-japanese-style-abc-alphabet-letter-illustration.zip`
- `horror-cartoon-alphabet-number.zip`
- `hand-drawa-grunge-brush-font.zip`

Os outros cinco arquivos contêm exemplos de efeitos tipográficos em palavras. Seus estilos de cor e sombra orientam os acabamentos sorteados em cada letra.

- `japan-text-effect-editable-karate-kungfu-text-style.zip`
- `ninja-sword-text-effect-editable-warrior-cartoon-text-style.zip`
- `samurai-japan-text-effect-editable-warrior-sword-text-style.zip`
- `sushi-text-effect-editable-japan-food-text-style.zip`
- `sushi-text-effect-editable-japanese-seafood-customizable-font-style.zip`

Para regenerar os TTFs, instale Pillow, NumPy, contourpy e fontTools em um ambiente Python e execute `python scripts/fonts/build-section-title-fonts.py DIRETORIO_DOS_ZIPS` a partir da raiz do projeto. Os arquivos originais devem ter os nomes acima. Verifique os direitos de distribuição dos arquivos fornecidos antes de publicar uma versão pública.

Os títulos mantêm o reveal e o texto acessível originais. O efeito começa após uma espera aleatória de 2 a 8 segundos enquanto o título está visível. A saída começa de 1 a 5 segundos após o início do ciclo, com o mesmo intervalo sorteado entre ciclos. A entrada abre o espaçamento, traça os quadrados alternados e faz o morph de cada letra; a rotação começa perto do fim desse morph. A saída reverte essas etapas. O texto original mantém as quebras e o tamanho de layout em todas as fases, sem Elastic Text nesses títulos. A fonte de cada posição muda no próximo ciclo e os quadrados trocam de paridade. A cada ciclo, cada letra sorteia uma amplitude entre 7° e 25° e gira entre os dois extremos simétricos desse ângulo. A animação pausa fora da tela, em abas ocultas e quando o movimento está desativado.
