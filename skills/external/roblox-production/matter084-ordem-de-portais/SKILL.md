---
name: matter084-ordem-de-portais
description: "Evite portais ou pedestais de fim de rodada com um quadro de estado incompleto declarando dependências corretas no Loop do Matter 0.8.4."
---

# Ordenar abertura de portais por dependências no Matter

## Quando usar

O sistema da rodada cria um novo portal; por um quadro o portal aceita interação antes que a chave da fase seja validada, ou a abertura aparece só no quadro seguinte. Não tente resolver relação de dados com uma espera arbitrária.

## Procedimento

- Monte uma tabela de produção e consumo: **ler transição de rodada → criar entidade e contexto do portal → resolver se está disponível → refletir na apresentação**. Para cada dependência, escreva o campo que existe apenas depois do produtor.
- No mesmo evento do `Loop`, registre as dependências causais via `after` com as referências aos sistemas agendados. Agende o grupo com `Loop:scheduleSystems`. Não combine `after` e `priority` no mesmo descritor em 0.8.4: o código dessa tag rejeita a combinação, embora o comentário de API sugira uma restrição diferente. Se houver prioridades independentes, valores menores vêm primeiro; não confunda isso com dependências.
- Elimine ciclos separando leitura de intenção e confirmação. Não assuma ordenação causal entre eventos distintos. Quando a apresentação roda em evento diferente, passe um snapshot publicado que já reúna a decisão e seus dependentes; se ainda não existe, use estado pendente ou fechado.
- Envie a atualização visual só quando houver estado confirmado. Trocar o desenho sem corrigir o gate de interação mascara o defeito.

## Caso de verificação proposto

Rastreie uma transição com IDs previsíveis. Na primeira rodada em que o portal existe, a interação deve ficar fechada se ainda não existe contexto e a apresentação não deve contradizer o estado confirmado. Teste uma referência faltando e um ciclo antes do release. Defina sucesso por ordem dos registros e consistência de decisão, sem prometer paridade temporal entre eventos de frame.

## Origem

Guia documental para projetos que já usam Matter 0.8.4. Veja [fontes e mudanças](SOURCE.md) e a [licença MIT](LICENSE.txt). A verificação descrita é proposta, sem instalação, script executável ou sessão de Studio embutida.
