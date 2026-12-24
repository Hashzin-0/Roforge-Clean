---
name: roblox-beam-curva-painel-giratorio
description: Diagnostique a curva de um Beam decorativo em painéis 3D Roblox com eixos dos Attachments no mundo, controles numéricos e verificações separadas de visibilidade.
license: MIT
---

# Corrigir um Beam decorativo que entorta quando a estação gira

Use para um corrimão de luz indicando a próxima cabine ou para uma conexão ornamental entre duas partes do mesmo painel 3D. Este procedimento é para Beam no mundo do jogo. Ele não tenta criar um feixe de interface 2D, substituir foco/input de um botão, simular colisão ou resolver iluminação física da cena.

## 1. Faça a curva ser visível antes de estilizar

Coloque o **Beam** e seus dois Attachments sob **Workspace** em uma bancada descartável, com os pontos presos a cópias das partes da estação. Atribua **Attachment0** à origem e **Attachment1** ao fim. Parta de Enabled ligado, cor sólida, largura perceptível, transparência zero, sem textura e com ZOffset zero. Mostre a curva isolada, de frente, sem esconder um ponto atrás do painel.

- Tudo some: confirme os dois vínculos e a hierarquia antes de mexer em brilho, textura ou curva.
- Só some ao olhar de lado: compare **FaceCamera** desligado e ligado na mesma posição. Isso muda a orientação da faixa renderizada para o observador, não o caminho da curva.
- A linha aparece e os extremos estão corretos, mas o arco sai ou chega do lado errado: revise os eixos e sinais abaixo.

## 2. Leia os quatro pontos em uma única referência

Use **WorldPosition** para as origens e **WorldAxis** para o eixo X de cada Attachment no mundo. Não misture essas posições com o eixo X local do pai. Com A e B como posições, u e v como eixos unitários e s e t como **CurveSize0** e **CurveSize1**:

- P0 = A
- P1 = A + u × s
- P2 = B − v × t
- P3 = B

Os dois pontos internos não são pontos pelos quais a luz precisa passar. Eles determinam a saída e a chegada. Exemplo de bancada: A = (0, 0, 0), B = (8, 0, 0); u = (0, 1, 0), v = (0, −1, 0); s = t = 4. Isso põe P1 = (0, 4, 0) e P2 = (8, 4, 0); a metade do parâmetro da curva fica em (4, 3, 0). Ao inverter só o eixo do segundo Attachment, P2 cai para (8, −4, 0) e a curva cruza o plano y = 0 no meio em vez de arquear só acima. Compare essa assinatura antes de tentar compensar por textura ou largura.

Rotacione em conjunto as partes da estação e os seus Attachments, sem alterar os valores de CurveSize. Numa rotação matemática de 90° em torno de Z sobre a origem, (x,y) vira (−y,x); o ponto médio passa para (−3,4,0). Na cena, observe se o arco permanece do mesmo lado **em relação ao painel**, não se conservou a antiga direção global.

## 3. Reintroduza a aparência em etapas

1. Note se a curva está serrilhada ou segmentada demais sem textura. Para sequências de cor e transparência, comece com **Segments** pelo menos igual ao maior número de pontos das duas sequências menos um; isso é piso de representação, não garantia de suavidade. Compare com mais subdivisões na distância útil antes de aumentar todo o mapa.
2. Só então volte a aplicar textura autorizada, variação de largura e transparência. Confira as extremidades sem mover os Attachments. Se entram outras faixas, compare primeiro com uma só; evite ajustar profundidade para mascarar uma curva errada.
3. Lembre que o efeito é independente do estado do painel: rótulo, foco e seleção continuam compreensíveis quando o Beam é ocultado ou não aparece naquele ângulo.

**Aceite:** os pontos esperados batem com a bancada, o arco acompanha a estação girada e o teste de ângulo distingue curvatura de visibilidade. Registre a configuração de cada eixo, o número de segmentos, um quadro de frente e um oblíquo. A posição é verificável por geometria; a aparência precisa de inspeção no Studio e não pode ser declarada validada só pelos cálculos.
