---
name: matter084-minimapa-deltas-reconciliar
description: "Use queryChanged no Matter 0.8.4 para manter marcadores Roblox coerentes ao adicionar, mover e remover entidades entre quadros."
---

# Reconciliar marcadores do mapa por deltas Matter

## Quando usar

No minimapa, alterar o ícone de uma estação cria uma cópia em vez de atualizar, ou retirar a estação deixa um marcador órfão. A experiência já usa Matter 0.8.4 e pode separar a projeção visual do estado ECS.

## Procedimento

1. Vincule cada marcador ao ID da entidade por um mapa de apresentação. Dentro de um sistema executado pelo `Loop`, percorra `World:queryChanged` a cada chamada e no mesmo local. Controle a frequência do desenho ou o estado visível depois de consumir os deltas; pôr a consulta atrás de um temporizador pode apagar seu estado de acompanhamento quando o sistema pula aquela chamada.
2. Trate `old` ausente como adição e `new` ausente como remoção. Atualize por ID quando os dois existirem. A primeira execução inclui entidades já presentes; reaplicar o resultado não deve duplicar nenhum marcador. Para uma remoção, libere só a instância visual registrada para o ID, não um modelo compartilhado.
3. Considere o delta uma fotografia da diferença desde a última observação. O Matter pode combinar várias mudanças da mesma entidade; a lista também não é um histórico ordenado. Se a regra precisa contar cada passagem ou tocar cada aviso, modele eventos explícitos em separado.
4. Não edite os registros de mudança, pois podem ser compartilhados. Se o projeto limpa o mundo inteiro via `World:clear`, limpe também a projeção visual de modo explícito: o reset amplo não produz todas as remoções como deltas.

## Caso de verificação proposto

Prepare dois pontos antes da primeira chamada. Para um deles, mude o rótulo duas vezes antes da próxima projeção; remova o segundo. O mapa mostra dois marcadores na estreia, depois apenas o sobrevivente com o último rótulo, sem prometer duas transições. Feche a UI enquanto a projeção continua consumindo deltas; reabra e confirme que os IDs não duplicaram.

## Origem

Guia documental para projetos que já usam Matter 0.8.4. Veja [fontes e mudanças](SOURCE.md) e a [licença MIT](LICENSE.txt). A verificação descrita é proposta, sem instalação, script executável ou sessão de Studio embutida.
