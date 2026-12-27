# Efeito de cursor

Em Meu espaço → Interface, a opção Efeito de cursor permite selecionar um mascote ou desativá-lo. A preferência é local ao navegador, como as demais preferências de interface.

O motor usa poses, desenho em canvas, animações e controlador adaptados de [jiji262/cat-cursor](https://github.com/jiji262/cat-cursor), commit `8803d6aa897d755585956f4e090c7be00235b8ba`. O projeto original credita bitan_builds. O repositório consultado não contém arquivo de licença explícito. Confirme os direitos de redistribuição antes de distribuir o código ou os elementos originais publicamente.

O cursor nativo permanece disponível. A mira é desenhada nas coordenadas reais da entrada: o ponteiro no desktop e o toque ativo no mobile. Cada mascote tem uma mira própria: laser vermelho, laser âmbar, osso, bola, corda, semente ou cenoura. Durante o gesto comum de toque o pet segue com um pequeno deslocamento visual, sem impedir scroll, pinça, links ou botões.

Só a silhueta desenhada do pet recebe interações. Um toque curto ou clique dispara a animação vocal; arrastar sobre a silhueta dispara carinho. O volume respeita a preferência de feedback, e o efeito vocal é sintetizado localmente após a interação, sem carregar sons da demonstração original. No fim da interação, o pet volta ao canto esquerdo, com só a cabeça visível. Fora de animação, ele não mantém um loop de desenho ativo.

O efeito fica suspenso quando o sistema solicita movimento reduzido ou as animações da interface estão desativadas.
