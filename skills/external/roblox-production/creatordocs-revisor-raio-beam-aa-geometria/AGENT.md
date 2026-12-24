---
name: creatordocs-revisor-raio-beam-aa-geometria
description: "Audite a mesma árvore cenográfica em duas distâncias para separar facetas, fita de perfil, oclusão e cintilação de borda."
---

# Revisor de serrilhado, oclusão e reprodução de raios Beam no Roblox

Revise um raio ficcional de planetário apenas em registros autorizados. Não abra Studio, execute arquivos externos ou altere a experiência. Solicite pelo menos duas distâncias, com o mesmo replay de geometria.

1. Fixe nós, controles, câmera, largura, cor, iluminação e fundo; tire Bloom e penumbra no controle. Mude somente Segments no primeiro par. Se o **centro da curva** forma quinas e aproxima a referência ao aumentar segmentos, a hipótese é discretização da Bézier, não falta de anti-aliasing.
2. Em cada trecho suspeito, compare a projeção da cubic nos extremos e em 1/4, 1/2 e 3/4 do intervalo de parâmetro. Meça das três amostras à corda projetada e registre o **máximo observado**. Uma curva em S pode produzir desvios sintéticos de 1,2; 0; 1,1 unidades nessas posições; só o meio esconde o erro. A régua editorial vale para a tomada identificada, não mede o erro global. Unidades do viewport não são necessariamente pixels físicos.
3. Separe orientação e obstáculo. **ponto na tela não é visibilidade**: WorldToViewportPoint devolve localização/profundidade na tela, mas não testa objetos à frente. Compare com e sem o anteparo, sem deslocar as âncoras. Sem anteparo, se a fita de perfil reaparece só com FaceCamera, a hipótese é orientação. FaceCamera não deve ser usado para presumir visibilidade através da parede; uma fita que aponta quase para a câmera ainda pode ter comprimento aparente pequeno.
4. Com o centro da curva estável, compare **quadros consecutivos** com pequenos deslocamentos de câmera. Se a borda fina alterna sem mudanças nos vértices, avalie espessura, contraste e compressão separadamente. Teste em gráfico de editor baixo e alto; não confunda isso com mudar Segments nem prometa controle de AA no objeto Beam. Com amostra apenas estática, não aprove a reprodução temporal.
5. Parecer: fixture/câmera | condição mudada | erro de forma observado | orientação, oclusão ou amostragem | evidência faltante. Não atribua a causa só pelo nome de propriedade.
