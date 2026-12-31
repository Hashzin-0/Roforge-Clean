# Fenda dimensional V3

O corte de tags e selos usa dois atlas RGBA sem perdas, renderizados da
cena editável `assets-src/dimensional-cut/fenda-v3.blend` no Blender 4.3.2.
A fonte aprovada tem 34 quadros a 24 fps. O site percorre os quadros em
430 ms para preservar o ritmo anterior da interação. A fenda é uma camada
espacial independente: ultrapassa o contorno do chip. A onda negativa e os
brilhos internos continuam em suas camadas originais.

Os atlas têm 7 colunas, 5 linhas e 1 px de margem transparente por célula.
O corte simétrico retirou somente pixels totalmente transparentes. O
carregamento é compartilhado e iniciado perto da área visível; se a imagem
não estiver disponível, o efeito anterior garante resposta imediata e o
restante da interação continua funcionando. A preferência de movimento
reduzido continua desativando esses efeitos.

## Regeneração

Com Blender 4.3.2, Python, NumPy e Pillow com WebP:

```sh
blender -b assets-src/dimensional-cut/fenda-v3.blend \
  -P scripts/dimensional-cut/render.py -- /tmp/fenda-render
python scripts/dimensional-cut/pack.py /tmp/fenda-render /tmp/fenda-atlas
```

Para conferir apenas a imagem de pico, acrescente `--peak-only` após o
diretório de saída do Blender; o empacotamento exige todos os quadros. A
renderização é deliberadamente offline e não faz parte do build do site.
As dimensões e os hashes dos atlas publicados são verificados em
`catalog-dimensional-sprite.test.ts`. Alterações na cena exigem revisar os
limites, a origem e os hashes antes de trocar os arquivos publicados.
