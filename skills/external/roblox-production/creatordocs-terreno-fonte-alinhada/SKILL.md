---
name: creatordocs-terreno-fonte-alinhada
description: Importe heightmap e colormap sem inverter orientação, trocar biomas ou perder a escala de altura.
---

# Importação alinhada de terreno Roblox

## O que preparar

Comece com uma região descartável no Studio. Guarde os dois mapas a partir do mesmo recorte, resolução e origem. No heightmap mantenha a informação de altura em cinza; no colormap use a paleta oficial de materiais, sem suavização nas bordas nem filtro de cor. A cor visual do bioma não é o identificador do material no mapa de importação.

## Procedimento

1. Faça um recorte piloto com um marco assimétrico, como um pico num só canto, e uma área plana com dois biomas adjacentes. Variações diagonais e níveis baixos devem ficar distinguíveis.
2. No editor de terreno, use Create → Import. Defina posição e extensão da região antes de importar. Se o formato ocupar um retângulo, compare proporções nos eixos horizontais e ajuste a amplitude vertical separadamente.
3. Importe primeiro o mapa de altura. Compare o canto do pico, a direção de descida e a diferença de altitude esperada. Se houver espelhamento, corrija a origem ou o eixo no arquivo fonte e repita o recorte.
4. Aplique o mapa de material alinhado. Se materiais trocarem na borda, confira a amostra RGB do mapa exportado contra a paleta oficial; o Studio pode aproximar cores desconhecidas. Não repinte o resultado inteiro para esconder erro de origem.
5. Passe ao recorte de produção só depois de aprovar a amostra. Projete água e transições separadamente, registre a escala em studs e mantenha cópia pré-importação para voltar.

## Aceite

Entregue captura com os três pontos de referência alinhados, posição e tamanho usados, altura medida em dois marcos e material esperado em cada lado da transição. Quem abrir a cópia deve conseguir repetir o recorte sem intervenção manual no resultado.
