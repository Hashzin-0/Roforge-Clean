---
name: creatordocs-moldura-nove-fatias-assimetrica
description: "Converta margens da imagem em SliceCenter e verifique cantos rígidos ao estender um painel para títulos de tamanhos diferentes."
---

# Nove fatias sem deformar uma moldura assimétrica

Use este procedimento quando um mesmo painel de missão precisa aceitar títulos curtos e longos sem esticar o brasão dos cantos. A entrega é a régua das quatro margens, o retângulo de corte e uma dupla de provas visuais. Não transforme uma ilustração inteira em moldura: um motivo que atravessa uma região elástica também será esticado.

1. Parta de uma única imagem em resolução conhecida, sem recorte de atlas. Marque onde termina a arte rígida de cada canto, nas coordenadas do arquivo original. Meça do lado correspondente para dentro: esquerda, topo, direita, base. Não presuma que os lados são simétricos nem meça na captura escalada.
2. Num ImageLabel com a imagem carregada, defina ScaleType como Slice. No editor de nove fatias de SliceCenter, as quatro medidas são **distâncias às bordas**. Ao levar os valores à propriedade Rect, os dois últimos números passam a ser **coordenadas a partir da origem**. Em uma imagem de 96 × 64 px, margens esquerda 11, topo 7, direita 17, base 13 produzem mínimo (11, 7) e máximo (79, 51). O centro fonte mede 68 × 44 px. Digitar (17, 13) como máximo não é equivalente.
3. Isole a escala: SliceScale = 1, sem escala adicional de ancestral e com o mesmo PNG. Compare um quadro 96 × 64 com outro 204 × 108. No segundo, os cantos conservam seus detalhes, as bordas superior e inferior alongam na horizontal, os flancos na vertical e o centro se expande nos dois eixos. A reserva central geométrica passa a 176 × 88 px nessa referência simples. Um detalhe deformado que encosta na linha pede mover o corte para fora do detalhe ou rearranjar a arte.
4. Se a espessura precisar mudar como escolha de design, altere SliceScale numa segunda comparação, sem editar SliceCenter ao mesmo tempo. Teste o menor quadro previsto antes de aprovar: se o destino for menor que a soma das bordas rígidas no eixo, não conte com espaço positivo para o centro. Ajuste arte, escala ou mínimos do layout. A fatia não cria margem interna para o texto; posicione o rótulo e seu padding separadamente.

Entregue resolução da fonte, quatro offsets, Rect e escala usados, tamanho mínimo aprovado e uma captura por proporção. Os números acima são uma bancada geométrica editorial, não um resultado medido em Studio.
