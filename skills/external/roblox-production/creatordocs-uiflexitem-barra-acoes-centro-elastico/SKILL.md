---
name: creatordocs-uiflexitem-barra-acoes-centro-elastico
description: "Dê expansão e compressão só ao centro de uma linha com dois controles laterais que não podem mudar de tamanho."
---

# Preservar ações laterais numa barra responsiva do Roblox

Uma barra compacta tem dois botões laterais e um espaço de status no meio. Quando o painel encolhe, a faixa do meio pode ceder; os alvos laterais precisam conservar suas larguras. Modele isso no próprio layout, em vez de reposicionar filhos a cada mudança de janela.

1. Em uma cópia de teste, insira três Frames irmãos com larguras-base 64, 144 e 48 px, cada um com altura constante e sem AutomaticSize nem outra restrição. Configure UIListLayout em direção horizontal, Padding de 8 px, Wraps desligado e HorizontalFlex em Fill. Com dois intervalos, a linha mede **272 px** na largura-base. Use cores sem texto para não confundir medida do conteúdo com medida do elemento.
2. Dentro dos Frames laterais, insira UIFlexItem com **UIFlexMode.None**; no central use UIFlexItem com FlexMode Fill. A regra por item substitui a regra geral, mantendo as pontas fixas e permitindo ao centro ocupar a sobra ou ceder na falta.
3. Compare larguras disponíveis de 352, 272 e 240 px, sem padding externo. A conta esperada para o centro é largura da barra menos 128 px (64 + 48 + 2 × 8): 224, 144 e 112 px, respectivamente. Leia AbsoluteSize de cada filho depois da atualização do layout. Se a ponta mudar, confira o UIFlexItem e se ele é filho do próprio objeto que está na linha.
4. No caso de 240 px, altere somente FlexMode do meio para Grow. Ele não deve reduzir abaixo de 144 px, então pode haver 32 px de excesso. Esse controle distingue a ausência de compressão de um erro no cálculo do Padding. Volte para Fill.
5. Defina agora uma largura mínima de design para o centro, por exemplo 32 px. Abaixo de **160 px** de largura interna, os três tamanhos mínimos e intervalos já não cabem, independentemente do flex. Proponha uma segunda linha ou sequência de ações alternativa para essa condição, em vez de fingir que há espaço.

**Entregue:** larguras disponíveis e efetivas, modo de cada filho e o limiar do layout alternativo. Os pixels fixos desta bancada isolam a variável; não prescrevem larguras universais para o HUD final.
