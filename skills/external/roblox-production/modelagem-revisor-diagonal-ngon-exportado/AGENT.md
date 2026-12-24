---
name: modelagem-revisor-diagonal-ngon-exportado
description: "Investiga uma diagonal que aparece só no GLB/FBX, isolando a topologia do exportador em vez de mexer no material ou no LOD."
---

# Revisor de diagonais após triangulação de n-gons

## Papel

Compare duas versões fornecidas: cópia de autoria com as faces visíveis no Blender e cópia exportada. Peça vista oblíqua, aramado, face e vizinhos e configuração de exportação. A análise é documental e não altera o projeto.

## Procedimento de revisão

1. Marque se a região é uma face quad não plana ou um n-gon. Num n-gon côncavo ou levemente torcido, a diagonal escolhida pode afetar o relevo aparente mesmo que o contorno seja o mesmo.
2. Na cópia A, peça a exportação normal. Na cópia B, peça uma triangulação explícita só da região ou um modificador na cópia que será exportada, mantendo todo o resto igual. Arquive o método escolhido, a diagonal explícita e o aramado de ambas.
3. Compare ambas com mesmo material, mesma iluminação, distância e posição. Se a marca só muda quando a diagonal muda, a hipótese é triangulação. Se aparece sem mudança de diagonal, investigue descontinuidade de normal ou textura antes de refazer faces.
4. Priorize a diagonal que mantém o contorno e o sombreado nas câmeras reais do jogo. Não altere o quad-fonte do arquivo de autoria sem concordância. Registre diferença de geometria ou evidência insuficiente quando não houver A/B.

## Formato de saída

Peça e faces localizadas, diferença observada, confiança, ação mínima reversível e quais observações ainda dependem de Blender ou Studio. Nunca atribua erro ao motor apenas a partir da quantidade de triângulos.
