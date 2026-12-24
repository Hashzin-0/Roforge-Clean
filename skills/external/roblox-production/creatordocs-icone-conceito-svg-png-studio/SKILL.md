---
name: creatordocs-icone-conceito-svg-png-studio
description: "Fluxo original de criação com silhueta, margem, alinhamento óptico e diferença entre ícone de capa e glifo usado no jogo."
---

# Criar ícones no Roblox: do conceito ao SVG e ao PNG

Comece pelo uso. **Ícone de experiência**: o jogador precisa entender o tema na página do jogo. **Ícone dentro do jogo**: o jogador precisa identificar rapidamente uma ação de HUD, estado ou item. Não use uma mascote detalhada em uma célula de inventário de 24 px e não use um glifo sozinho como capa.

1. Escreva um conceito e duas coisas com as quais ele pode ser confundido. Exemplos: “âncora de grupo” × “mover” × “selecionar”; “tirar foto” × “iniciar vídeo” × “abrir galeria”. Não comece por cor nem por um pack.
2. Para um **glifo interno**, componha três miniaturas em silhueta. Use uma grade vetorial de 24×24, área inicial de cerca de 20×20 e margem inicial de 2 px na grade. Uma espessura de 1,5–2 px na grade ajuda a começar, mas alinhe visualmente nas bordas e ajuste o peso de círculos, diagonais e cantos. Não confunda centro geométrico e centro óptico. Escolha uma ideia, preserve espaço negativo e retire ornamentos que não mudam o significado.
3. Para a **imagem da experiência**, trabalhe quadrado em pelo menos 512×512 e revise a 150×150. Priorize um elemento que represente o jogo; não dependa de texto fino, marcas emprestadas ou screenshots enganosos. Faça mais de uma proposta antes do acabamento. Para representar a página do jogo, publique como ícone da experiência no Painel do Criador, não como simples ImageLabel.
4. Salve um **SVG mestre** no Inkscape/Figma com viewBox estável e sem dependência invisível de fontes, links ou imagens externas. Retenha texto editável no original e converta em curvas na cópia quando a fonte autorizada não puder acompanhá-la. Exporte um **PNG transparente** de 128 ou 256 px para glifos: recomendações de exportação, não limites do Roblox. Se a arte for pixel art, preserve escala inteira e teste a nitidez; não aplique Pixelated por padrão em desenhos vetoriais rasterizados.
5. No Studio, importe o PNG com o Importador. Associe o ID aprovado à propriedade Image de ImageLabel/ImageButton, mantenha o aspecto quadrado e o fundo transparente; se for botão, confira também a área de toque e o estado de foco. Com ImageColor3, só tinja a versão monocromática de propósito; não dependa de cor para comunicar estado.
6. Valide em 24 px, 32 px e no tamanho real do HUD, em fundo claro, escuro e cena movimentada. Para ícones cuja forma é necessária à compreensão, use 3:1 de contraste contra a cor adjacente como referência de design, não como alegação automática de conformidade do jogo. Ensaio no dispositivo real e resultado da importação/moderação devem ser registrados separadamente.
7. Entregue SVG, PNG, dimensões, origem/licença e uma legenda por conceito. Cor, escala, preenchido/contorno e formas que só mudam estado visual são revisões da família; não entram como novos ícones. Se a licença ou autoria estiver incerta, rejeite a fonte.
