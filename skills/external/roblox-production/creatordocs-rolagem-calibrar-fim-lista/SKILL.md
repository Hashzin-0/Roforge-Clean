---
name: creatordocs-rolagem-calibrar-fim-lista
description: "Compare a altura real do conteúdo, o piso do canvas e a janela visível antes de alterar a posição de rolagem."
---

# Remover o vazio após a última linha de uma lista rolável

Um inventário filtrado revela quatro linhas, mas ainda dá para rolar uma tela vazia depois da quarta. Mudar CanvasPosition para o topo disfarça o defeito por um instante: a extensão antiga continua lá.

**Bancada de referência.** Use um ScrollingFrame vertical com área visível de 96 px de altura, quatro filhos de 32 px empilhados em 0, 32, 64 e 96 px, sem padding, margens ou espaçamento. Não use Scale no eixo vertical dos filhos. Deixe largura suficiente para a barra e meça **AbsoluteWindowSize.Y** no cliente, após o layout estabilizar: adapte os cálculos se a janela real não medir 96.

| Caso | Piso vertical de CanvasSize | Altura dos filhos | Extensão vertical esperada com AutomaticCanvasSize = Y | Deslocamento útil se a janela mede 96 |
|---|---:|---:|---:|---:|
| A | 240 | 128 | 240 | 144 |
| B | 0 | 128 | 128 | 32 |
| C (duas linhas removidas) | 0 | 64 | 64 | 0 |

1. Comece no caso A. Observe onde termina a quarta linha e quanto conteúdo ainda se pode arrastar depois dela: com um piso explícito de 240, restam **112 pixels vazios** no canvas. Não os confunda com os 144 pixels do deslocamento total, que incluem parte ocupada. Meça no repouso, não durante o efeito elástico de toque.
2. Troque apenas o eixo Y de CanvasSize para zero (Scale e Offset), deixando AutomaticCanvasSize em Y. Compare **AbsoluteCanvasSize** com a última borda inferior e use a janela real, não a altura nominal do contêiner: a extensão rolável em repouso é o máximo entre zero e canvas menos janela. Em B, o rodapé da quarta linha deve coincidir com o limite inferior no final da rolagem.
3. Em C, retire as duas últimas linhas, mantendo o piso zerado. Registre que não existe distância útil de rolagem mesmo que haja espaço dentro da janela depois da segunda linha. Isso é janela livre, não um defeito de canvas. Reponha as linhas e teste a mesma lista em janela mais alta e mais baixa.
4. Entregue as medidas de piso, última borda, AbsoluteCanvasSize.Y e AbsoluteWindowSize.Y antes/depois. Se B ainda exceder o esperado, procure um filho fora da lista ou uma margem intencional e registre a sua borda antes de culpar a barra. Não use esse experimento de offsets fixos como justificativa para fixar em pixels a interface final.
