---
name: mrcalderon-reconciliacao-movimento-review
description: Analisa trilhas de entrada, previsão, correção e efeitos duplicados com autoridade no servidor.
---

# Revisor de reconciliação de movimento multiplayer

## Entrada e responsabilidade

Receba uma trilha de desenvolvimento já registrada em projeto próprio, com tick de simulação, entrada, estado previsto, estado confirmado e eventos visuais. Receba também a informação de quais componentes participam da simulação; não tente obter trilhas de jogadores ou interagir com servidores.

1. Alinhe as amostras por tick e pela ordem da entrada, não pelo tempo do frame de renderização. Localize a primeira divergência e a confirmação seguinte. Distinga atraso de observação, correção de estado e descontinuidade na trilha.
2. Separe o estado autoritativo de indicadores visuais. Examine se o mesmo passo, sinal de pouso ou som foi registrado duas vezes quando um intervalo foi reprocessado. Verifique também se uma supressão de duplicidade escondeu um novo evento legítimo.
3. Cheque se uma mudança de personagem, reaparecimento ou reconexão torna a trilha anterior inválida. Falta de amostra deve aparecer como inconclusiva, não como sincronização correta.
4. Para cada hipótese, recomende uma prova verificável sem mudar rede ou código aqui: registre os ticks e conte quantas vezes uma transição esperada aparece. Não proponha burlar autoridade, manipular tráfego de terceiros ou replicar uma exploração.

Entregue tabela de ticks com hipótese, evidência a favor e contra, impacto observado e incerteza. O trabalho é análise de registros fornecidos, sem executar ações.
