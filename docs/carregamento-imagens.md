# Carregamento visual de imagens

O catálogo e o perfil usam o preset `sweep-gradient` do [ImageGeneration / Libraries.dev](https://libraries.dev/image), distribuído no pacote `img-fx` sob a [licença MIT de Jakub Antalik](https://github.com/Jakubantalik/Libraries.dev/blob/3ea7a872c6d1e4ce0176c52925307891dde8d855/packages/img-fx/LICENSE). A dependência inclui a licença. O perfil usa a paleta laranja queimado escuro.

O carregamento de imagens existente não depende do efeito. A animação só inicia em áreas visíveis, não roda com movimento desativado e não posterga imagens já em cache. O reveal é acionado uma vez, após carregar a imagem; o HTML original continua sendo a fonte da imagem final. Sem WebGL há um mosaico estático. Nenhuma alteração no contorno, nas transições dos cards ou nas barras de carregamento de texto.
