---
name: creatordocs-meshpart-renderfidelity-silhueta-distancia
description: "Meça como o modo de renderização muda o desenho de uma MeshPart, sem confundir malha visual, colisão ou objeto descarregado."
---

# Conservar a silhueta de um marco a distâncias de jogo

Um grande marco de cenário precisa continuar reconhecível desde a passagem mais distante. O vazado central ou uma ponta fina some em algumas vistas. Antes de remodelar o asset, separe simplificação de malha, pouca resolução na tela e simples ausência do objeto.

1. Use uma MeshPart autorizada, com uma forma fácil de marcar: bordo dentado, saliência fina ou abertura grande. Não altere malha, escala, iluminação e aparência no decorrer do A/B. Em ambiente de teste, marque três pontos de câmera na mesma direção: **100, 350 e 650 studs**. Faça o marco ocupar pixels suficientes nas três tomadas sem trocar lente entre os modos comparados e mantenha o enquadramento coerente.
2. Prepare dois controles no mesmo lugar testados separadamente: Automatic e **RenderFidelity = Precise**. Em Automatic a referência documenta níveis mais alto, médio e mais baixo para as três faixas escolhidas; Precise pede o nível mais alto em qualquer distância. Compare as duas versões na **mesma distância** e na mesma configuração de qualidade, não uma captura próxima com outra longe.
3. Em cada par, marque um traço que ficou, um que sumiu e a largura aproximada em pixels. Se sob Precise a abertura também some no enquadramento distante, a captura pode não ter resolução para distingui-la. Não declare que a simplificação a removeu só porque a câmera estava mais longe. Se a instância sumiu por streaming, frustum ou oclusão, invalide aquele par: não é uma amostra de tesselação.
4. Se a diferença afeta comunicação do jogo, simplifique o detalhe frágil no desenho base ou compare Precise só naquele marco. Performance é um ramo separado a testar e pode sacrificar detalhe. Não presuma benefício de FPS ou uma quantidade fixa de triângulos; meça no aparelho da meta antes de aplicar em lote.
5. Entregue a tabela distância/modo, as capturas equivalentes e a decisão por marco. Verifique separadamente uma passagem física se alguém reportou colisão: a bancada trata o desenho renderizado, não o colisor.
