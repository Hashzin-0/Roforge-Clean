# O preço é texto editável ou parte de uma imagem?

Uma vitrine tem dois textos que parecem similares no desenho: a assinatura artística do evento e o preço que muda conforme a oferta. Uma imagem pode servir para preservar o lettering da assinatura. O preço precisa continuar como texto para mudar dentro do jogo e ter leitura consistente entre idiomas. A conversão da referência distingue o texto criado com uma fonte disponível no Roblox da camada preparada para rasterização.

Se a configuração pede rasterizar uma camada mas a imagem correspondente não está disponível, o conversor pode manter o texto com outra fonte e explicar a substituição no relatório. Isso preserva um conteúdo legível, não a aparência original. Não trate a ausência de uma fonte nativa como razão para converter todos os rótulos de interface em imagens.

Para comparar, use uma palavra curta e outra longa com o mesmo significado, e simule uma alteração de preço no quadro. Registre o que permaneceu editável e o que depende de outra imagem para mudar. Uma versão que parece idêntica na frase de exemplo pode não suportar texto variável ou tradução no espaço que foi reservado.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Colaboradores de figrbx (thynomex)**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 4803ab81b](https://github.com/thynomex/figrbx/blob/4803ab81b2a1347dfee8d5c69f49287f24cbc20c/packages/core/src/convert.ts); seções de referência: Text native and rasterization paths; Fallback when a baked image is absent. [Licença da fonte e desta edição: MIT](https://github.com/thynomex/figrbx/blob/4803ab81b2a1347dfee8d5c69f49287f24cbc20c/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
