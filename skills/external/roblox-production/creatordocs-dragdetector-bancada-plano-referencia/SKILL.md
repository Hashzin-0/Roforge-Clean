---
name: creatordocs-dragdetector-bancada-plano-referencia
description: "Defina o arrasto de uma placa cenográfica pelo referencial fixo da mesa, não pelos eixos da câmera ou da interface."
---

# Arrastar uma peça no plano de uma mesa inclinada

Uma placa numa mesa inclinada deve deslizar sobre sua superfície quando o jogador a arrasta. Ela não deve subir conforme a câmera se inclina. Monte o controle no seu próprio projeto com objetos e propriedades padrão do Studio; não é preciso adicionar script.

1. Use como bancada uma peça ancorada com a superfície voltada para seu +Y local. A placa de teste é outra BasePart ancorada, plana, sem solda com a mesa, posta na posição central esperada. Marque a origem num ponto fixo da mesa e trace dois eixos em cores contrastantes no tampo: essas marcas vão servir de escala e não se movem com a placa.
2. Na placa, configure DragDetector com TranslatePlane e resposta Geometric. Selecione a mesa fixa para **ReferenceInstance**, não a placa. Defina **Axis = (0, 1, 0)** no referencial da bancada: TranslatePlane usa esse vetor como normal, não como direção permitida. Agora o deslocamento deve seguir o **plano XZ local**.
3. Compare duas tomadas, uma lateral e uma diagonal. Marque a posição da placa no início de cada arrasto e observe se o movimento acompanha o tampo em ambas. Depois altere só o modo, numa cópia, para TranslateViewPlane. Esse modo acompanha a câmera; ele serve de controle para distinguir um plano do objeto de um plano comandado pela vista.
4. Para experimentar uma área retangular de deslocamento, use valores mínimo/máximo distintos em X e Z, com o mínimo menor que o máximo em cada eixo. Comece no centro e arraste para ambos os lados em cada eixo; registre os extremos em relação às marcas físicas e verifique se sua origem bate com a da bancada. Não trate limites iguais em Y como trava: o modo planar é o responsável por excluir o movimento normal.
5. Entregue eixos da mesa, referência, modo, marcas de avanço e limite observado. Os limites restringem o movimento proposto pelo detector, não são paredes, não testam a largura da placa e não impedem que outro sistema mova o objeto. Se a placa precisa caber toda numa área, recue as marcas de centro pela metade do seu tamanho em cada direção e confira o bordo.
