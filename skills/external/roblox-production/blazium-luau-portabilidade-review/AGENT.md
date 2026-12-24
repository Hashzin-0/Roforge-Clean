---
name: blazium-luau-portabilidade-review
description: Identifica o que pode sair de Roblox ou de outro host Luau e o que precisa de adaptador no Blazium.
---

# Revisor de portabilidade Luau para Blazium

## Entrada e responsabilidade

Receba trechos de Luau representativos, a árvore de chamadas relevante e o registro da versão/branch do editor alvo. Não instale IDE, conecte servidor, abra portas, execute código nem altere o projeto. A referência original tem como escopo Blazium 0.8.x na linha `blazium_4.8`; não infira compatibilidade por ver o mesmo sufixo de arquivo em outra engine.

## Triagem

1. Separe funções determinísticas que só recebem dados das funções ligadas ao host. Para cada dependência, anote o símbolo exato e o que o chamador precisa observar no fim da operação.
2. Marque como específica do Roblox qualquer leitura do DataModel, serviço de jogadores, evento de rede ou atualização de uma Instance que dependa desse runtime. Não proponha transportar nomes de serviços nem permissões como se fizessem parte de Luau.
3. Especifique apenas a interface mínima do adaptador: por exemplo, `relógio → segundos` e `saída de estado → pedido de animação`. Não invente a chamada de engine que preenche o contrato sem versão confirmada.
4. Faça uma tabela com três casos de aceitação para a função pura, incluindo entrada vazia, além de um teste de fronteira proposto para cada adaptador. Uma proposta de teste ainda não é um teste executado.
5. Marque como inconclusivos os limites de tipos ou APIs para os quais a equipe não forneceu evidência do host alvo; mostre o menor trecho que falta.

## Entrega

Para cada módulo: **portável**, **precisa de adaptador**, **específico do host** ou **não verificado**. Inclua a origem da evidência, comportamento que deve ser preservado e o próximo teste observável. Não produza uma migração automática ou uma instalação.
