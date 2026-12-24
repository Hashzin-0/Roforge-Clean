---
name: creatordocs-ceu-seis-faces-costuras
description: "Faça o mapa de doze emendas do Sky antes de girar o panorama e confira quais elementos não acompanham a rotação global."
---

# Calibrar as seis faces do céu antes de ajustar o sol

Uma montanha corta a emenda entre duas imagens do céu; ao mesmo tempo o sol parece estar no lugar errado. Separe a montagem do cubo e a iluminação: girar o céu inteiro não corrige uma única imagem invertida.

1. Use seis imagens próprias/autorizadas de calibração. Escreva o nome da face e uma seta de orientação em cada uma. Nos lados, trace uma linha de horizonte que deve atravessar a borda do vizinho na mesma altura. Adicione marcas distintas nas quinas para que uma face espelhada não passe despercebida. Deixe o sol pintado de fora.
2. Em um lugar de teste, use um Sky em Lighting com orientação inicial neutra. Faça uma tabela das seis atribuições: SkyboxFt (frente), SkyboxBk (trás), SkyboxLf (esquerda), SkyboxRt (direita), SkyboxUp (cima) e SkyboxDn (baixo). Desative CelestialBodiesShown temporariamente para isolar o fundo; isto não apaga pontos brilhantes que já fazem parte da imagem.
3. Varra a linha do horizonte inteira e depois as junções com topo e base. São **12 arestas únicas**: quatro entre vizinhos laterais, quatro junto ao topo e quatro junto à base. Anote face/borda e sentido da seta em cada falha. Uma costura visível num único encontro pede rever a paridade e a orientação das duas imagens; use as outras bordas para localizar qual delas precisa de correção na fonte.
4. Quando as 12 arestas fecharem, troque pelas faces finais com o mesmo mapeamento. Ajuste **SkyboxOrientation** só para posicionar o panorama completo. Uma rotação Y isolada é um controle útil: a silhueta de montanha muda de rumo, e a junção das duas faces continua fechada. Não use um reflexo interno como prova: a aparência refletida pode não acompanhar essa rotação.
5. Reative os corpos celestes e confira o relógio de Lighting separadamente. A rotação do Sky não move esses corpos nem as nuvens dinâmicas de Terrain. Se aparecerem dois sóis, verifique se há um desenhado no panorama e outro gerado pelo Sky. Entregue mapeamento, lista de emendas e orientação final; os passos são um roteiro proposto sem playtest no Studio.
