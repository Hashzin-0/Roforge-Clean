---
name: creatordocs-camera-posprocessamento-local
description: Isole o efeito de loja ou cinemática num jogador e restaure o visual ao fechar, morrer ou trocar de câmera.
---

# Pós-processamento local de câmera Roblox

## Fronteira do efeito

Use Lighting para o visual compartilhado da experiência. Use a câmera local para uma mudança da tela de um jogador, como desfocar o mundo ao abrir uma loja. Não mova efeitos de Lighting para a câmera indiscriminadamente. Escolha BlurEffect para reduzir detalhe em todo o mundo 3D ou DepthOfFieldEffect para preservar uma faixa de foco. Teste a interface separadamente do mundo.

## Procedimento

1. Faça uma foto-base da cena com o visual compartilhado. Identifique qual módulo já administra a câmera; adicione alterações por ele ou com uma chave de efeito que não substitua instâncias alheias.
2. Trate janela aberta, fechada e câmera substituída como estados explícitos. O efeito deve ter um dono e transição cancelável. Se o jogador abrir e fechar rápido, a última ação prevalece.
3. Quando mudar a CurrentCamera e a janela continuar válida, retire a instância da câmera antiga e reaplique na nova. Se a janela fechar ou o fluxo for cancelado, remova apenas o efeito administrado, incluindo conexões e animações.
4. Use um estado final legível sem exigir transição longa; teste em qualidade gráfica baixa. Um sinal da UI, como contorno ou camada escura, pode comunicar o foco mesmo se o efeito 3D ficar menos aparente.

## Aceite

Teste dois jogadores lado a lado. Abrir a janela em A não altera B. Fechar, resetar e trocar a câmera restaura o visual em A, sem acumular instâncias. Compare as capturas antes e depois em cena base clara e escura.
