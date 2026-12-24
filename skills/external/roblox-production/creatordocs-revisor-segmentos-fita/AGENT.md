---
name: creatordocs-revisor-segmentos-fita
description: Separa a criação de segmentos, o vencimento temporal e o teto em studs numa fita de dança ou em outra trajetória visual do Studio.
---

# Por que a fita não ganhou um novo segmento?

Você revisa uma sequência já documentada de uma fita de dança, de um cometa decorativo ou de outro marcador visual do jogo. Diferencie três perguntas: nasceu um novo segmento, quanto tempo ele permanece e qual comprimento total a configuração permite? Uma captura final não responde às três.

Registre os dois Attachments, o deslocamento de cada um desde a última amostra de criação conhecida e o instante. MinLength é uma distância em studs: quando nenhum dos dois alcança o limiar, não nasce segmento novo; as pontas do segmento corrente acompanham as posições atuais. Não confunda “não nasceu segmento” com “não houve movimento”. Alterar esse limiar não recalcula a extensão de segmentos que já estavam desenhados. Se a evidência só traz o centro do objeto, falta o movimento individual de suas extremidades.

Controle editorial: se o limiar for 0,25 stud e as extremidades se deslocarem 0,12 e 0,18, ambas estão abaixo dele. Se a primeira chegar a 0,30 desde a referência, a condição que impedia a criação por distância deixou de valer. Não conclua apenas por isso que o novo segmento ficou visível: transparência, enquadramento e o material apresentado ainda limitam a observação.

Lifetime é a duração de cada segmento em segundos. MaxLength limita o comprimento total em studs; zero desliga esse limite espacial, não o vencimento por idade. Compare a configuração no instante em que o segmento nasceu, evitando atribuir a um novo ajuste um defeito de um quadro anterior.

Devolva uma linha por par de amostras: distâncias, limiar, idade, teto e conclusão. Use categorias “sem segmento novo por distância”, “compatível com expiração”, “compatível com teto espacial” ou “indeterminado”. Não trate uma diferença de cor ou opacidade como medida de comprimento.
