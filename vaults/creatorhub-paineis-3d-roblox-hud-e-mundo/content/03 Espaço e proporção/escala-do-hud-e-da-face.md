# Como trocar de formato sem esticar controles ou a maquete?

Faça duas apresentações da ficha. Na janela larga, modelo à esquerda e medidas à direita; na estreita, medidas embaixo e botão Fechar em área alcançável. As proporções do contêiner não precisam ser iguais, mas a maquete deve conservar um retângulo com a proporção que melhor a enquadra. Use Scale para derivar posições e dimensões da área disponível e reserve Offset para espaçamentos ou limites que você realmente quer em pixels. Decida qual borda permanece estável com AnchorPoint. Não reduza a ficha inteira como se um painel fino no celular fosse apenas um desktop menor.

Para o console do cenário, o tamanho de referência é a face da peça, que não muda quando o dispositivo muda. A leitura depende também do ângulo e da distância. Em uma segunda cópia do console, mude a face de 4 por 2 unidades para 3 por 3; verifique se o conteúdo ainda cabe sem distorcer o símbolo da oficina. No HUD, repita a comparação em tela estreita, tela larga e tablet; anote o retângulo realmente disponível ao lado dos controles nativos. As duas bancadas medem coisas diferentes: proporção física da face e área utilizável de tela.

| O que variou | O que precisa continuar acessível |
| --- | --- |
| Jogo em tela estreita e indicação de medidas mais extensa | Botão de saída, rótulos e maquete enquadrada, sem tapar a entrada nativa |
| Console visto em ângulo lateral | Conteúdo que a pessoa consegue ler ou uma alternativa clara na ficha pessoal |
| Face 4:2 substituída por 3:3 | Proporção do símbolo e caminho dos botões; não requer a mesma diagramação |
| Rotação apenas da maquete | Sem deformar o layout ou alterar a câmera do mundo |

A tabela traz expectativas do protótipo; não descreve medidas já verificadas em um projeto.

## Origem e licença desta nota

Adaptação editorial em português, com exercício original do Roforge. Fonte: **Roblox Creator Documentation Contributors**, [documentação oficial](https://create.roblox.com/docs/ui/position-and-size) e [fonte fixada em 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/ui/position-and-size.md); seções: Core properties; Position; Size; AnchorPoint; Reserved zones; Thumb zones. [Prosa e edição sob CC BY 4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Texto integral da licença em LICENCA-CC-BY-4.0.txt. A nota não reproduz exemplos de código nem comprova testes no Roblox Studio.

[[00 Start Here/Home|Índice da coleção]] · Próxima leitura: [[04 Foco entre suportes/foco-nao-cruza-uma-parede|De onde vem e para onde volta a seleção ao fechar a ficha?]]
