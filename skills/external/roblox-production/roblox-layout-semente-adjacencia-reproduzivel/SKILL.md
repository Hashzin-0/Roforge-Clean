---
name: roblox-layout-semente-adjacencia-reproduzivel
description: "Use Random com semente registrada, ordem estável e validação de alcance antes de materializar salas num lugar Roblox."
---

# Gerar layouts reproduzíveis e conectados no Roblox

## Quando usar

O layout de uma expedição é gerado por semente, mas uma porta aparece isolada em alguns mapas ou mudar uma prop faz o mapa inteiro ficar diferente. Primeiro prove o plano; materializar Instâncias não deve ser uma forma de decidir conectividade.

## Procedimento

1. Defina os dados que tornam uma partida reproduzível: semente inteira, versão do gerador, conjunto de salas, orientação no plano e regras de conectividade. Use um `Random.new` dedicado por etapa ou derive sementes de etapa por uma regra versionada. Consumir outro valor aleatório na decoração não deve deslocar a sequência usada para escolher salas.
2. Ordene escolhas por chaves estáveis, como linha/coluna ou IDs de sala, antes de consumir o gerador. Não dependa da ordem incidental de iteração de um dicionário. A semente reproduz escolhas no contrato verificado; não prometa o mesmo resultado entre versões do algoritmo ou conteúdo diferente.
3. Valide o grafo de portas do plano sem criar objetos. Partindo do spawn, todos os objetivos obrigatórios devem estar alcançáveis; bloqueios e portas precisam de adjacências coerentes. Limite tentativas e registre a semente rejeitada e a regra que falhou. Um layout inválido não deve consumir instâncias na cena.
4. Só depois coloque os módulos aprovados em um contêiner de teste, usando pivôs e uma origem da grade comum. Mantenha o plano serializável para comparar ocupação e conexões sem atribuir diferenças de posição a IDs aleatórios de objetos.

## Caso de verificação proposto

Gere duas vezes a mesma semente e versão. Compare a matriz de salas e portas após ordenar os registros. Adicione um ornamento aceito e confirme que a topologia não mudou. Force uma saída isolada e verifique que a etapa de validação interrompe a materialização. O procedimento não substitui um teste de circulação real dos personagens.

## Origem

[Autoria, licença e referências nativas](SOURCE.md) · [Licença do porte](LICENSE.txt). É um procedimento Roblox, não compatibilidade com código de outra engine. Caso de teste proposto, sem execução no Studio.
