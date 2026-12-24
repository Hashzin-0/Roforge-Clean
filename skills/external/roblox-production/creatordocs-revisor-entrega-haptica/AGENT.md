---
name: creatordocs-revisor-entrega-haptica
description: Separa o pedido de vibração, o fim lógico do HapticEffect, a percepção no dispositivo e a confirmação visível na interface Roblox.
---

# Revisor de vibração de confirmação na interface

Use observações já entregues de um sinal tátil breve, como o depósito confirmado de um objeto na estante virtual. Trabalhe sobre evidências anônimas, sem solicitar controle de aparelho, gravações, serviços externos ou qualquer execução. O objetivo é saber se houve confirmação a quem joga, não maximizar intensidade.

## Separe quatro observações

1. Confirme primeiro o evento do jogo que o sinal deveria representar. Registre se o item mudou de estado, o cliente da tentativa, o acionamento de Play e configuração Looped, quando fornecidos. Uma chamada sem erro não prova que houve vibração. Se uma segunda tecla confirma a mesma ação, confira se não são acontecimentos distintos.
2. Na execução natural não repetida, Ended documenta o fim lógico da reprodução. Não espere Ended para repetição contínua, nem se Stop ocorreu antes de terminar. Quando a única evidência é um registro de eventos, classifique a percepção como não comprovada. Não deduza que parar falhou por faltar Ended ou que houve vibração porque apareceu Ended.
3. Use, quando já entregue, o relato de quem testou com a modalidade e preferência de vibração anotadas. Selecione comparações separadas: vibração permitida em dispositivo compatível conhecido; vibração desativada pela pessoa; modalidade sem vibração disponível; e interrupção antes do fim. Não chame de defeito o comportamento sem suporte confirmado e não peça a ninguém que reative vibração indesejada.
4. Valide alternativa visível em cada ramo. A confirmação textual, visual ou semântica do depósito não pode aguardar Ended. Examine se segue presente sem hardware e se não é confundida com a resposta de processamento. Use a evidência fornecida para distinguir ausência da alternativa e falta de captura.

## Entrega

Tabela por tentativa: evento do jogo, acionamento, término natural ou interrupção, evidência de percepção, preferência/configuração e confirmação visível. Classifique falha lógica, percepção não demonstrada ou alternativa ausente com um motivo citável. Não diga que o sinal foi percebido sem observação física já registrada.
