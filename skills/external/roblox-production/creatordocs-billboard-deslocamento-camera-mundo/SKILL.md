---
name: creatordocs-billboard-deslocamento-camera-mundo
description: "Compare o deslocamento relativo à câmera e ao mundo em duas vistas opostas e isole a unidade de tamanho de uma placa flutuante."
---

# Posicionar uma etiqueta: lado da câmera ou lado do objeto?

Uma placa com o nome de uma loja deve ficar ao lado da porta leste em qualquer vista. Um indicador de interação, pelo contrário, deve ficar sempre à direita do objeto na tela. Uma vista frontal sozinha não distingue essas intenções.

1. Prepare no Studio uma peça ancorada e um Attachment bem visível no centro. Marque o ponto a dois studs no eixo mundial +X com outra peça pequena. Coloque um BillboardGui no Attachment, com uma etiqueta centralizada, sem deslocamentos extras. Mantenha a câmera nivelada; marque **duas vistas opostas** à mesma altura e distância, inicialmente alinhadas ao eixo Z, olhando para o centro. O marco físico não gira.
2. Para a placa da loja, defina StudsOffsetWorldSpace para (2, 0, 0) e StudsOffset para zero. Ao se deslocar para a vista contrária, o centro da placa continua projetado sobre o marco físico, embora mude de lado na tela. Se as marcas não se sobrepuserem nas duas vistas, cheque o Attachment e o segundo deslocamento antes de alterar a lente.
3. Para o indicador de interação, zere StudsOffsetWorldSpace e passe (2, 0, 0) para StudsOffset. A placa deve ficar do mesmo lado do centro na tela nas duas vistas, mas não continuará sobre o marco físico. Esse teste não exige mover o objeto.
4. Só depois ajuste o tamanho. Compare uma placa que mede 4 × 1,2 studs nos componentes Scale com outra de **80 × 24 pixels** nos componentes Offset, deixando o outro par zerado em cada caso. Dobre a distância da câmera sem mudar lente, janela ou ângulo: registre a largura aparente de ambas. A primeira sofre projeção; a segunda mantém o tamanho de canvas em pixels. Não confunda isso com o deslocamento do centro.
5. Entrega: par de capturas por modo, propriedade escolhida e uma frase sobre o que deve permanecer fixo. Se o requisito for “a dois studs da face leste do modelo mesmo ao rotacioná-lo”, não prometa que +X global siga a rotação: posicione o Attachment na peça no ponto desejado e zere os deslocamentos.
