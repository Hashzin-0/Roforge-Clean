---
name: matter084-expiracao-consulta-duas-fases
description: "Processe expiração em lote sem depender de um iterador vivo que pode mudar enquanto entidades e composições são alteradas no Matter 0.8.4."
---

# Expirar itens em duas fases de consulta Matter

## Quando usar

A vitrine de coleta de um simulador guarda fichas temporárias. Na troca de rodada, algumas fichas vencidas sobrevivem ou aparecem duas vezes no log de descarte. O próprio laço que consulta fichas também muda sua composição ou as despawna.

## Procedimento

1. Capture um tempo de corte para toda a rodada de trabalho. Na primeira passagem, leia os componentes e guarde apenas os IDs que se enquadram na política de expiração. Não misture revelar uma recompensa, mudar a composição e decidir quem é o próximo candidato no mesmo percurso.
2. Na aplicação, revalide se o ID ainda existe, se continua sendo a ficha esperada e se a data que observou não foi estendida. Descarte uma vez, não repita a conclusão em outro sistema. Se decisões concorrentes podem vencer, explicite qual sistema é dono de finalizar a expiração.
3. Prefira a lista curta de candidatos se a maior parte ficar. Quando precisa congelar todo o conjunto da passagem, `QueryResult:snapshot` materializa os resultados antes das mudanças e drena a consulta; aloca e percorre todos os resultados. Isso não é deep copy nem garante que as entidades ainda existem na aplicação.
4. No 0.8.4, iteração viva pode refletir alterações feitas no World durante o percurso. Não dependa da ordem das entidades, de contiguidade entre IDs ou de retirar a próxima entidade como se estivesse percorrendo uma lista imutável.

## Caso de verificação proposto

Sem alterar o tempo de corte, prepare seis fichas: duas que vencem, duas que ficam, uma com validade estendida entre as duas fases e uma que desaparece nesse intervalo. Compare candidatos, ações efetivas e estado final. Só as duas expiradas que continuam presentes e elegíveis geram descarte e evento de resultado; a já sumida não gera segundo aviso.

## Origem

Guia documental para projetos que já usam Matter 0.8.4. Veja [fontes e mudanças](SOURCE.md) e a [licença MIT](LICENSE.txt). A verificação descrita é proposta, sem instalação, script executável ou sessão de Studio embutida.
