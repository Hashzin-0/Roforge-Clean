---
name: creatordocs-figma-banner-zona-segura-fit-crop
description: "Use uma moldura de recorte de teste para preservar o motivo principal quando o ImageLabel preenche um card alto."
---

# Desenhar um banner responsivo com zona segura no Figma e Roblox

Uma ilha flutuante é o motivo central de um banner de missão, mas some no formato vertical. Prepare a ilustração no Figma e valide o recorte real do ImageLabel. Não achate botões ou texto obrigatório no PNG.

1. Faça a arte principal num frame de 1200 × 600 px. Escolha duas aberturas de teste: 900 × 450 (mesma proporção) e **360 × 450** (prioridade móvel). Não ajuste a composição só pela janela maior; sobreponha guias no desenho de origem para os dois formatos.
2. No piloto vertical, com Crop e recorte central, a escala é 0,75 para cobrir a altura de 450. A abertura de 360 px mostra 480 px da arte original: **x = 360 a 840**, com toda a altura. Delimite essa coluna no Figma. Deixe margem extra de composição, por exemplo de x = 384 até 816, para o assunto importante. Estrelas e elementos laterais podem ficar fora do recorte; o marco da ilha precisa caber dentro. Use a máscara só na prévia, sem cortar o arquivo de origem.
3. No mesmo desenho, com Fit no piloto vertical, a escala é 0,30: a imagem mede 360 × 180 no card. Veja o espaço acima/abaixo e decida entre preencher o fundo com uma cor própria ou manter Crop. Evite Stretch se deformar a silhueta. Se um elemento indispensável não cabe no recorte vertical, componha uma arte vertical distinta em vez de reposicionar a título de tentativa.
4. Antes de exportar seu PNG, esconda guias e rótulos de aprovação. No Studio, conecte o arquivo autorizado à célula, com **texto nativo separado** e ação no controle da UI. Comece sem seleção de subretângulo para comparação e veja se o assunto corresponde às guias nos dois tamanhos. A zona calculada é do piloto central; margens, sobreposições, outra proporção ou recorte deslocado exigem medir outra vez.
5. Entregue a arte, a captura com guias em Figma, as duas vistas Studio e a decisão Fit/Crop. Atualize a guia com a menor abertura que o jogo realmente usa. Não deduza aprovação no mobile só porque a exportação PNG deu certo.
