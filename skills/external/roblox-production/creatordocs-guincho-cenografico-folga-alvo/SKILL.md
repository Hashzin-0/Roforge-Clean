---
name: creatordocs-guincho-cenografico-folga-alvo
description: "Calibre o RopeConstraint de uma cesta de cenário. Distinga limite passivo, alvo do guincho e distância observada na mesma simulação."
---

# Calibrar um guincho cenográfico de cesto

Use para a cesta de um pequeno poço no cenário do jogo. Diferencie **a folga permitida**, **a distância que o motor busca** e **a separação observada**. Não é uma receita para equipamentos físicos.

1. Prepare num local de teste do Studio um suporte ancorado e uma cesta livre. Ponha um Attachment no ponto do suporte e outro no ponto de suspensão da cesta; confira os dois vínculos do RopeConstraint. Comece sem colisões no trajeto, sem outra ligação prendendo a cesta e sem o guincho. Length é a separação máxima da corda passiva, não uma barra que empurra os pontos para longe. Ao aproximar a cesta, pode sobrar corda.
2. Anote a configuração inicial. Exemplo de bancada: Length de 14 studs, dois pontos inicialmente a cerca de 12 studs; recolhimento para WinchTarget = 8, depois extensão para WinchTarget = 11. Mantenha ambos dentro da referência dessa cena. Ligue WinchEnabled. Use WinchSpeed **positivo tanto para recolher quanto para soltar**. Inverter o sinal não inverte o movimento: valor negativo é reduzido a zero. É a troca de alvo que distingue as duas etapas.
3. Compare CurrentDistance no mesmo contexto de simulação antes e depois de cada mudança. Essa leitura não é replicada; não misture uma medida do cliente com outra do servidor como se fossem uma única série. Separe três casos: aproxima-se e estabiliza; começa a mover e fica presa em contato com o cenário; não reage. No terceiro, confira ancoragem, vínculos e WinchEnabled antes de experimentar WinchForce. A força é um teto, a rapidez de resposta é outro ajuste; altere uma variável por vez. A razão entre variação de distância e velocidade desejada **não garante** duração do movimento.
4. Recoloque a colisão final e observe o percurso com a carga visual do jogo. Quanta oscilação é aceitável depende do cenário: não confunda a rotação livre dos dois attachments com falha do alvo. Espessura visual não é ajuste de força.

Entregue tabela por etapa: comprimento passivo, alvo, velocidade desejada, contexto, distância observada e impedimento. Registre como não ensaiado tudo o que for apenas estimativa; não registre esta bancada como partida executada.
