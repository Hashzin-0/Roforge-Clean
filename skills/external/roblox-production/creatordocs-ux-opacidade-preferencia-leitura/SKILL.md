---
name: creatordocs-ux-opacidade-preferencia-leitura
description: "Use a preferência de opacidade do jogador nos painéis de leitura e verifique o contraste em fundos claros, escuros e em movimento."
---

# Adaptar o fundo da interface para leitura sem esconder o mundo inteiro

O placar de uma cooperativa Roblox passa diante de céu claro e árvores escuras. Em vidro translúcido, as instruções perdem contraste, mas transformar também texto e ícones em vidro piora o problema. Crie uma resposta de UX à preferência de fundo, não um controle global de todos os efeitos.

1. Separe em três camadas: fundo que sustenta a leitura, texto/controle que comunica e decoração. Marque explicitamente os fundos de quadro de missão e ajuda que devem responder à preferência. Não inclua espaçadores transparentes, rótulos sem fundo ou a tela inteira só porque são GuiObjects.
2. Guarde a **transparência de base** do estilo, por exemplo 0,60. Multiplique-a pela **PreferredTransparency** corrente: com 1, mantenha 0,60; com 0,35, use **0,21**; com 0, o fundo fica opaco. Não aplique o multiplicador novamente sobre o valor já reduzido a cada mudança, porque a troca de 0 para 1 não recuperaria o estilo original. Não precisa escurecer o texto.
3. Na bancada, compare 1 → 0,35 → 0 → 1 em um céu claro, um fundo escuro e um trecho de cena em movimento. A última versão deve coincidir com o estilo inicial. Para testar no seu projeto, mantenha foco e estado do painel durante a troca e inclua a maior fonte suportada; fundo legível não compensa texto cortado.
4. Julgue rótulos essenciais, contorno de foco e botão destacado em cada fundo real. Se a clareza ainda falha em 1, uma preferência optativa não resolve o visual padrão. Melhore a cor de base ou adote uma placa sólida naquela região. Não declare conformidade geral por ter mudado apenas um multiplicador ou por uma única captura.
5. Entregue mapa de camadas responsivas, valores de base e preferências, fotos antes/depois e estados ainda ilegíveis. O jogador não precisa perder a posição de leitura nem refazer a seleção ao alternar a preferência.
