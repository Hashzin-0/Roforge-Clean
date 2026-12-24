---
name: creatordocs-terrain-transecto-liquido-solido
description: "Compare os canais líquido e sólido de um trecho de praia em grade de 4 studs, sem repintar nem confundir o material com água."
---

# Ler uma faixa de margem sem repintar o Terrain

Para diagnosticar uma praia de jogo que parece seca numa vista e molhada em outra, registre o que existe no terreno antes de culpar o material, a iluminação ou o personagem. Use leitura do Terrain do próprio local de teste, sem escrever voxels. O objetivo é um corte local rotulado, não medir profundidade física nem simular natação.

1. Delimite um trecho pequeno da margem e guarde os limites em studs. Para Terrain:ReadVoxelChannels, alinhe a Region3 à grade de 4 e use resolução 4. No controle de papel, os extremos (-5, -1, 5) e (9, 5, 14) se expandem para (-8, -4, 4) e (12, 8, 16). São 20 × 12 × 12 studs e, portanto, 5 × 3 × 3 = 45 voxels. O anel acrescentado pelo alinhamento não fazia parte da pergunta inicial: identifique-o separadamente.
2. Peça SolidMaterial, SolidOccupancy e LiquidOccupancy. Consulte Size e use o mesmo índice X, Y, Z nas três matrizes; não troque profundidade por altura. Para os limites alinhados do exemplo, o centro da primeira célula é (-6, -2, 6). Registre posição e ocupações, não só o nome do material. Na API por canais, o indício de água vem de LiquidOccupancy, não de procurar Water no campo SolidMaterial.
3. Classifique casos didáticos: ar, sólido 0 e líquido 0, sem ocupação; ar, sólido 0 e líquido 0,6, presença de água sem solo; areia, sólido 0,35 e líquido 0,4, célula com os dois sinais; rocha, sólido 1 e líquido 0, célula sólida cheia. Uma célula cheia de sólido que não seja ar não tem líquido nesse modelo. Não converta 0,4 em uma lâmina de 1,6 stud nem some os canais para inferir uma cota de superfície: o corte não mede a geometria contínua. O visual da água, a colisão do avatar e o estado de nado são perguntas separadas.
4. Compare a mesma linha X/Z em duas alturas e a mesma altura em terra e no trecho alagado. Registre o que distingue material pintado de presença de líquido; se duas hipóteses continuarem possíveis, peça um único controle com posição identificada. Não tente corrigir apagando células nem leia o mapa inteiro para responder por um trecho.

Entregue os limites originais e alinhados, Size retornado, o corte com coordenadas e a classe de cada amostra. Uma tabela hipotética demonstra o raciocínio; não afirme que o local foi inspecionado no Roblox Studio sem a leitura real.
