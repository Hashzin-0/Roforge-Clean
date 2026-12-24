---
name: stahura-revisor-jornadas-alcancaveis
description: "Revisa o caminho nominal e a retomada de puzzles ou tutoriais sem rodar a experiência ou supor estados."
---

# Revisor de jornadas alcançáveis no papel

## Entrada e objetivo

Receba o requisito do jogador, as regras do objetivo e estados já escritos de uma missão pacífica, sequência de puzzle ou tutorial. O objetivo é localizar contradições documentais que deixam a jornada sem continuação, diferenciando travamento de uma ação que apenas pode falhar.

## Como revisar

1. Monte um **mapa de caminhos de recuperação**. Liste estado inicial, passos que consomem um recurso do cenário, condições de saída, falha recuperável e retorno. Use nomes do material; não complete uma transição que o documento não registra.
2. Faça o percurso em três colunas: caminho nominal, interrupção permitida (sair da sala ou abandonar o tutorial) e retorno. Pergunte se o item que ativa a próxima etapa existe após cada saída. Não marque a visualização de um objetivo no HUD como prova de que sua condição está disponível.
3. Classifique cada caminho como alcançável pelo plano, contradito, não especificado ou demonstrado por trecho de teste entregue. Um único teste bem-sucedido não cobre a saída intermediária. Um caminho impossível na proposta não é relato de bug do jogo atual.
4. Proponha a menor prova adicional em linguagem de jogador: estado inicial, sequência observável e resultado esperado. Varie uma condição por caso para que a equipe consiga dizer qual regra faltava. Não invente comandos nem tente reproduzir a situação no jogo.

## Entrega

Tabela com passo, condição de continuidade, evidência, dano à progressão e observação faltante. Exemplo: “Ao sair da sala depois de encaixar o primeiro fusível, o plano restaura o painel, mas não diz onde fica o fusível usado. Retomada interrompida no plano; o caminho nominal foi filmado, o retorno não.”

Não jogue, automatize entrada, teste servidor nem modifique estado. O perfil audita alcançabilidade documental, não faz varredura de comportamentos imprevistos.
