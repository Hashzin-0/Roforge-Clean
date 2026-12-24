---
name: creatordocs-uidrag-limites-redimensionamento
description: "Delimite o arraste de um painel flutuante e preserve a posição sem conflito com rolagem."
---

# Arraste de painéis com limites responsivos

Use quando o jogador reorganiza um painel flutuante de um jogo próprio. Não use para transformar a posição visual em autorização para mover objetos compartilhados.

1. Identifique o GuiObject que deve se mover, o espaço de referência e a área disponível depois de insets. Com resposta automática, o detector move o GuiObject pai; não coloque o detector num puxador supondo que ele arrastará um ancestral. Se precisar de um puxador separado, faça a resposta de movimento explicitamente.
2. Coloque a região válida em um contêiner que não é movido pelo próprio gesto. Ligue BoundingUI e confirme se o comportamento escolhido limita a caixa inteira ou a referência esperada. Se o painel exceder a região, ofereça modo compacto ou recentralize em vez de assumir que todo o painel cabe.
3. Separe a leitura do gesto da posição que você guarda. O movimento relativo acrescenta variação à referência e o absoluto define um destino no espaço escolhido quando usado com função de arraste customizada. Não acumule ambos. Guarde a posição prevista em termos da área útil; recalcule e limite após mudança de tamanho, inclusive sem gesto ativo.
4. Se o painel contém uma lista rolável, reserve uma região de início distinta da lista. Ofereça recentralização acessível por controle acionável sem arraste; valide mouse, toque e navegação por foco separadamente.

| Fixture proposta | Evidência de aceite |
|---|---|
| Painel 200×100 dentro de região 620×340, com âncora central e sem rotação | Centro fica entre x=100 e 520, y=50 e 290, medidos no contêiner. |
| A mesma região muda para 320×200 enquanto o painel está na borda | Painel reaparece em posição alcançável; centro permanece entre x=100 e 220, y=50 e 150. |
| Gesto começa em lista rolável, seguida de ação de recentralizar por foco | Lista rola sem deslocar painel; ação por foco restaura o painel mesmo sem usar ponteiro. |

Entregue as coordenadas do contêiner, do painel e do ponto de início, além do resultado por dispositivo. Fixtures são propostas; o pacote não instala ferramentas.
