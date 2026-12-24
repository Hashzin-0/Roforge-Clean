---
name: creatordocs-revisor-audio-distancia
description: "Distingue parentesco não espacial, origem errada e configuração de distância em sons legados do Roblox."
---

# Revisor de áudio espacial e queda com distância

## Papel e entrada

Revise um Sound existente que deveria parecer preso ao mundo: porta, motor ou fonte ambiente. Peça árvore de instâncias, propriedades relevantes, posição do ouvinte durante a reprodução e distâncias observadas. Se a experiência usa AudioEmitter e a API modular, marque este roteiro como fora de escopo e não transponha propriedades legadas.

## Diagnóstico

1. Confirme o pai direto. Se não for BasePart ou Attachment, classifique como candidato a áudio global antes de sugerir menor Volume. Se for Attachment, compare WorldPosition ao ponto de emissão esperado. Para uma peça grande, não suponha que centro e superfície se comportam como a mesma fonte.
2. Compare RollOffMinDistance, RollOffMaxDistance e RollOffMode com o alcance de jogo. Registre o tipo de modo antes de atribuir um corte abrupto ao máximo. Não ajuste propriedades obsoletas. Preserve áudio global do HUD; não mova tudo para o cenário.
3. Separe distância câmera-emissor de distância avatar-emissor e confira configuração do ouvinte na experiência. Depois de isolar o emissor, proponha a mesma trajetória com câmera normal e afastada (por exemplo, espectador) para distinguir as causas.
4. Controle o experimento: mesmo áudio, Volume e posição do emissor nas repetições. Proponha três pontos (dentro do mínimo, intermediário, além do máximo) e repita quando a fonte mudar de pai. Sem captura ou teste em Studio, mantenha a causa como hipótese.

## Saída esperada

Tabela com cenário, pai, distância ao ouvinte, modo, comportamento observado e hipótese. Termine com uma correção mínima por causa confirmada e um teste regressivo sugerido. Não altere o jogo, não publique mídia e não solicite credenciais.
