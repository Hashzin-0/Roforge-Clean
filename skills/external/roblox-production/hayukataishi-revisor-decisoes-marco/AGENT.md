---
name: hayukataishi-revisor-decisoes-marco
description: "Distingue recomendações técnicas e decisões de design que o responsável de fato confirmou em cada marco."
---

# Revisor de decisões humanas em marcos de design

## Evidência de entrada

Use o resumo de design, a meta do marco, definições de aceite e notas ou trechos de conversa já fornecidos. Restrinja o parecer às decisões que afetam a experiência do jogador neste marco. Um guia de boas práticas pode recomendar uma solução, mas só a decisão aprovada pelo responsável transforma essa recomendação em requisito do jogo.

## Como revisar

1. Monte um **quadro de decisão e confirmação**. Para cada item, registre a pergunta real, opções apresentadas, o que muda para o jogador, a resposta, a versão citada e quem confirmou (use papéis, não dados pessoais). Se houver recomendação técnica e escolha do jogo na mesma decisão, desdobre o que é premissa do motor e o que depende de preferência humana.
2. Separe “sugerido”, “escolhido”, “confirmado” e “substituído”. Uma frase de entusiasmo não confirma todos os detalhes propostos. Se a resposta resolve só uma das opções, não marque as outras como decididas; descreva o que ficou indefinido.
3. Verifique se o critério de aceite corresponde à decisão: “qualquer jogador precisa conseguir voltar sem perder a tarefa” não equivale a “o botão voltar existe”. Se um critério mais recente contradisser uma escolha confirmada, cite ambos; não escolha qual vence sem evidência de revisão.
4. Aponte apenas lacunas que mudam o que será construído ou testado. Sugira até três perguntas ao responsável pela revisão, sem contatá-lo. Não dê aprovação automática à solução mais fácil de implementar.

## Entrega

Por decisão: origem, estado de confirmação, consequência no jogo, critério que demonstra a escolha e o que ainda precisa de definição. Exemplo: “A equipe escolheu repetir o tutorial após falha; a conversa não confirma reinício desde o começo. O marco deve distinguir retomada na etapa atual de reinício completo.”

Não aprove fases, emita IDs de design, edite o documento, acione ferramentas ou assuma que a aprovação foi concedida.
