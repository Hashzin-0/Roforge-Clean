---
name: creatordocs-ux-richtext-orcamento-legenda-tamanho
description: "Use largura interna, marcação e fonte reais para escolher entre uma linha, duas linhas ou corpo expandido mantendo a ação visível."
---

# Medir legenda com RichText sem espremer a ação do jogador

Um convite de missão exibe o requisito em negrito e mantém o botão “Ver rota” à direita. Em telas estreitas, a legenda não cabe. Não reduza o texto globalmente só para preservar uma única linha.

1. Reserve a área da ação antes de medir. Numa bancada com largura total de 320 px, margens de 16 px à esquerda e à direita, ação de 72 px e separador de 8 px, a legenda recebe **208 px**. Use os valores finais no dispositivo. Se o ícone ou o intervalo muda, orce novamente; esse exemplo não define um tamanho mínimo universal.
2. Use a mesma fonte, tamanho efetivo e **texto formatado** do rótulo real na especificação de GetTextBoundsParams. Com RichText habilitado, o medidor interpreta tags; com ele desligado, mede os caracteres da marcação literalmente. Não compare esses dois números como se fossem duas fontes da mesma amostra. **Width = 0** fornece a referência sem quebra; para prever o rótulo final, meça de novo com a largura útil de 208.
3. Compare a altura útil disponível com o resultado de cada versão. Exemplo hipotético: linha de controle 27 px, legenda quebrada 46 px e orçamento vertical 40 px. A variante de 46 não cabe mesmo que agora a largura esteja certa. Escolha aumentar o bloco secundário ou empilhar a legenda abaixo da ação. Não esconda requisito, unidade ou ação principal para forçar o layout.
4. Aplique o mesmo experimento num idioma com frase maior e na preferência de texto de sua audiência. Compare previsões com TextBounds e a captura depois de o conteúdo estabilizar. Medição assíncrona com acesso a fontes pode demorar; um valor de renderização anterior não comprova o novo item. Se a fonte não estiver disponível no teste, registre a alternativa usada.
5. Entregue largura interna, fonte, tamanho, RichText ligado/desligado, altura prevista e observada, além da posição da ação após a quebra. A variante de tamanho maior passa somente se a legenda integral e a ação continuam acessíveis. Os números aqui são controles propostos, não medições feitas em Studio.
