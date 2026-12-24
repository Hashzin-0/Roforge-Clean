---
name: creatordocs-streaming-ciclo-cliente
description: Projete o cliente para sobreviver a entradas e saídas repetidas de um modelo sem duplicar efeitos ou travar a partida.
---

# Ciclo de entrada e saída no streaming Roblox

## Contrato do recurso

Escolha um conjunto pequeno, como um elevador formado por base, porta e painel. Anote o identificador que representa o elevador no estado do servidor. O modelo no cliente é sua apresentação local, não o registro que decide se o elevador existe ou quem pode usá-lo.

## Procedimento no Studio

1. Crie uma cópia de teste com streaming ligado e dois clientes. Coloque o elevador longe do spawn, com um percurso que alterne a área de interesse. Tome a fotografia do estado lógico de cada cliente antes da aproximação.
2. Use `Atomic` se a apresentação precisar dos descendentes iniciais juntos. Continue tratando a chegada e a ausência do modelo como casos normais. Uma peça inserida depois que o modelo já chegou não ganha a mesma garantia: reavalie essa peça quando ficar disponível.
3. Faça a apresentação anexar uma vez por instância local. Ao sair da área, desconecte sinais e pare o feedback local. Ao retornar, reconstrua a partir do estado vigente, sem repetir o evento de inauguração. Eventos de tags também disparam com streaming; não os use como prova de que o servidor criou ou apagou o objeto.
4. Simule uma atualização do estado antes de o elevador ficar visível. Cacheie apenas o estado necessário por identificador lógico e aplique-o ao voltar. Descarte resultados atrasados de uma geração anterior. Não bloqueie o HUD esperando um descendente distante.
5. Se a apresentação de um conjunto pequeno e crítico realmente precisar persistir para um dono específico, avalie `PersistentPerPlayer`. Para os outros clientes ele é tratado como atômico. Retire a exceção ao trocar de dono; não espere que o modelo suma imediatamente do cliente.

## Aceite observável

Repita entrada, saída e retorno três vezes. Em cada volta deve haver um único controlador e nenhum efeito inicial repetido. Registre o comportamento de uma atualização anterior ao primeiro stream-in e da adição de uma peça durante a sessão. Compare os dois clientes: nenhum fluxo pode depender de eles enxergarem a mesma árvore.
