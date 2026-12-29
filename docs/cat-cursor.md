# Efeito de cursor

Em Meu espaço → Interface, a opção Efeito de cursor permite selecionar um mascote ou desativá-lo. A preferência é local ao navegador, como as demais preferências de interface.

O motor usa poses, desenho em canvas, animações e controlador adaptados de [jiji262/cat-cursor](https://github.com/jiji262/cat-cursor), commit `8803d6aa897d755585956f4e090c7be00235b8ba`. O projeto original credita bitan_builds. O repositório consultado não contém arquivo de licença explícito. Confirme os direitos de redistribuição antes de distribuir o código ou os elementos originais publicamente.

O cursor nativo permanece disponível. Só o arraste mostra a mira, desenhada nas coordenadas reais da entrada. Tocar ou clicar na página, inclusive em controles, continua sendo uma interação e não mostra mira. Cada mascote mantém seu tipo de mira.

No mobile, a primeira direção acima do limiar decide o gesto inteiro: movimento lateral em área livre puxa o pet mesmo que depois vire para cima ou para baixo; movimento que já começa na vertical mantém o scroll nativo e o pet no ponto em que estava. Para mudar a intenção, solte o dedo e inicie outro gesto. Arrastes dos controles e gestos com vários dedos mantêm o comportamento da página. Durante o arraste, o corpo segue um ponto atrás da mira no caminho que o dedo realmente percorreu. Em uma virada, o pet desacelera antes de retomar a marcha. A posição avança no ritmo da tela mesmo que o Canvas precise espaçar algumas repinturas em um celular mais lento.

Só a silhueta desenhada do pet recebe a reação vocal e o carinho. O áudio respeita a preferência de feedback e é sintetizado localmente. Ao chegar ao alvo, o motor encerra a marcha e troca para a reação ou o repouso. Depois de inatividade prolongada, o pet anda até o canto esquerdo sem teleporte. A entrada sentada só toca uma vez por parada. Antes de deitar, o pet alterna a pose sentada e o olhar do clip de loading, sem indicar carregamento da página. As pausas e o limiar de cansaço são sorteados; scroll normal não reinicia o repouso. A borda da tela recorta naturalmente a parte do corpo que fica de fora; o motor não troca por um frame isolado do rosto. O sono continua animado a uma cadência menor.

O efeito fica suspenso quando o sistema solicita movimento reduzido ou as animações da interface estão desativadas.
