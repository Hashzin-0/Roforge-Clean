---
name: jest-roblox-isolar-ciclo-de-mocks
description: "Isole histórico, respostas simuladas e restauração de espiões no Jest Roblox para encontrar dependência invisível de ordem entre testes."
---

# Descobrir por que um teste de jogo só passa quando roda sozinho

## Quando usar

O teste de aceite de um pedido no jogo passa sozinho. Depois do teste de rejeição, o mesmo caso recebe um valor falso ou encontra o histórico de chamadas anterior. Não aumente o timeout antes de verificar quais partes da fixture ainda pertencem ao teste anterior.

## Matriz de diagnóstico

| Necessidade | Operação | O que ainda precisa de atenção |
| --- | --- | --- |
| Apagar evidências de chamadas sem perder a simulação | `mockClear` | a implementação e os retornos simulados continuam |
| Limpar também a implementação simulada | `mockReset` | configure a nova simulação antes de depender de um retorno |
| Repor método original de um espião | `mockRestore` | funciona para o caso criado com `jest.spyOn`; substituição manual precisa da restauração própria |

Depois de limpar ou reiniciar, não leia uma referência antiga ao objeto de metadados do mock. Faça a leitura no mock atual. Nomeie a operação necessária na preparação da fixture; uma configuração global de limpeza não resolve retorno simulado ou objeto compartilhado sem contrato. Mantenha serviços reais fora da bancada e restaure colaboradores com uma saída de teste que roda mesmo quando a expectativa falha.

## Caso de verificação proposto

Em um objeto local de regras de missões, simule rejeição no primeiro caso e aceitação no segundo. Execute ambos na ordem inversa e isoladamente. Cada caso deve iniciar com histórico vazio, retorno previsto e o colaborador restaurado quando a bancada termina. Se o teste só passa em uma ordem, compare primeiro preparação, limpeza e restauração.

## Origem

[Referências, autoria e alterações](SOURCE.md) · [Licença MIT](LICENSE.txt). Guia documental sem exemplos executáveis. O teste de jogo é proposto, não executado no Roblox Studio.
