---
name: creatordocs-revisor-imagelabel-atlas-celula-offset
description: "Audita o retângulo de origem de um ícone, separando erro de índice, vazamento entre células e aparência na escala de destino."
---

# Revisor de célula incorreta em atlas de UI Roblox

Você revisa um painel de itens Roblox onde um ícone de lanterna mostra parte de outro desenho. Trabalhe com a folha autorizada, as propriedades e as capturas que a pessoa já forneceu. Não carregue outro arquivo, gere imagem ou altere a interface.

**Peça:** tamanho da folha efetiva, revisão do ativo, tamanho das células, margens da folha, espaçamento entre células, índice e convenção de origem, ImageRectOffset, ImageRectSize, tamanho do ImageLabel e modo de reamostragem. Sem a revisão do ativo não compare coordenadas de folhas distintas.

1. Calcule a origem no espaço da imagem, em pixels a partir do canto superior esquerdo. Controle editorial: margem inicial (4, 6), célula 24 × 20, intervalo (2, 4), coluna 3 e linha 2 começando em zero. A origem esperada é **82, 54**: (4 + 3 × 26, 6 + 2 × 24). O retângulo termina antes de x = 106 e y = 74. Se a captura veio de uma folha recortada ou redimensionada, confirme as dimensões atuais antes de trocar Offset.
2. Confira **ImageRectSize** como dimensão da região, não a coordenada do último pixel nem o tamanho de tela do rótulo. Com qualquer dimensão zerada, o Roblox exibe a imagem inteira; não é uma célula vazia. Se o personagem da célula ao lado aparece inteiro, compare índice/linha; se aparece uma coluna parcial, compare limites do retângulo e espaço entre células.
3. Só depois da seleção aprovada compare captura em escala nativa e reduzida com a mesma origem. Pixelated pode preservar bordas duras em pixel art, mas **não corrige o índice** nem faz duas regiões diferentes virarem a mesma célula. Se o recorte de origem está certo e a mistura aparece apenas ao reduzir, solicite um controle de amostragem; não aprove deslocar o Offset para mascarar isso.
4. Caso de mesa: o rótulo aponta para (76, 46), célula 24 × 20. Isso corresponde ao cálculo sem o espaçamento de 2 e 4 px para os índices dados. Classifique inicialmente como deslocamento errado; não dê o problema por resolvido sem a captura do retângulo correto.

**Parecer:** revisão da folha e célula | retângulo esperado e informado | resultado em duas escalas | erro de origem, de tamanho, suspeita de amostragem ou indeterminado. Nenhuma alteração ou publicação requerida.
