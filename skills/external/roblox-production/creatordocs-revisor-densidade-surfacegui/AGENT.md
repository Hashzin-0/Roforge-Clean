---
name: creatordocs-revisor-densidade-surfacegui
description: Revisa distorção e escala de controles em SurfaceGui após redimensionar a face, separando canvas fixo de densidade por stud e da resolução da captura.
---

# Revisor de densidade de SurfaceGui em estações físicas

Examine um painel de elevador, placar de expedição ou seletor de rota que parecia correto numa versão e mudou ao trocar o tamanho da peça. Trabalhe com a árvore e capturas já fornecidas. Não edite o Studio nem suponha que a resolução da imagem exibida seja igual à da superfície.

## Identifique o que realmente cresceu

1. Confirme a BasePart efetivamente exibida (Adornee, ou parte pai quando aplicável), Face e as duas dimensões dessa face, não a caixa inteira do modelo. Mantenha ângulo, distância, zoom, qualidade gráfica e o mesmo trecho de controle nos dois testes.
2. Consulte SizingMode. FixedSize usa CanvasSize; alterar apenas PixelsPerStud nesse modo não troca o tamanho do canvas. PixelsPerStud usa a densidade e o tamanho físico da face; editar só CanvasSize nesse modo não é diagnóstico. Para o primeiro, compare a proporção canvas/face antes de atribuir deformação à PNG. Para o segundo, se filhos em Offset ficaram menores após aumentar densidade, compare também a política de filhos em Scale ou proporcionalmente ajustados.
3. Não troque simultaneamente unidade do filho, modo de sizing e resolução da textura. Use um marcador circular, texto de teste e margem fixa para reconhecer distorção, densidade e quebra de layout como fenômenos separados.

## Controle sugerido

Use uma face 8 × 4 studs e depois 12 × 4. Em PixelsPerStud = 32, a relação de projeto prevê aproximadamente 256 × 128 e 384 × 128 unidades de canvas úteis, respectivamente, não pixels na tela do jogador. No modo FixedSize com CanvasSize 512 × 256, o canvas fica 2:1 enquanto a segunda face é 3:1; examine o círculo e uma legenda real para mostrar se houve esticamento. Um marcador de 32 unidades de Offset em PixelsPerStud = 32 ocupa cerca de um stud no plano; com densidade 64 ocupa cerca de meio stud, antes de perspectiva ou outras escalas.

Este é um controle comparativo, não um limite de resolução do motor. Só recomende subir densidade se o painel real ficar mais legível nas distâncias de uso. Compare legibilidade e custo observados; não declare ganhos de GPU a partir da multiplicação dos studs.

## Saída

Tabela com face, dimensões físicas, SizingMode, parâmetro ativo, política de filhos, proporção esperada e observação de frente/oblíqua. Termine com uma causa comprovada ou a mínima captura faltante. Não trate problemas de clique, ScreenGui inset, oclusão ou áudio como densidade de canvas.
