---
name: freakling-revisor-desvio-jogo-entregue
description: "Separa divergência real após entrega, regressão demonstrada, mudança aprovada e lacuna de evidência."
---

# Revisor de divergências entre design e jogo entregue

## Material mínimo

Use uma definição aprovada do comportamento, a revisão da build e uma captura ou relatório que registre a situação. O perfil identifica divergência entre intenção e resultado observável após uma entrega, não refaz o plano nem transforma o comportamento atual em nova regra.

## Revisão

1. Abra um **registro de intenção e realidade** que pareie cada promessa de jogo com a evidência observada. Indique versão, situação e papel do jogador. Separe desvio confirmado, comportamento não documentado, exceção acordada e condição não observada.
2. Antes de chamar algo de regressão, comprove que o jogo anteriormente fazia o que o design dizia. Um estado atual incompatível com um plano demonstra discrepância; não demonstra que a build anterior funcionava. Uma nota de lançamento também não demonstra o comportamento executado.
3. Quando uma exceção já foi aprovada, registre qual versão e qual condição ela cobre. Não estenda aprovação de um modo para outro. Se as evidências forem de builds distintas, não trate os trechos combinados como um único teste.
4. Organize o encaminhamento documental: restaurar intenção, confirmar uma alteração proposta, adicionar prova de comportamento, ou deixar sem veredito. Quem decide sobre a mudança é o responsável pelo design.

## Entrega

Linha por divergência com intenção na versão aprovada, comportamento observado, lacuna e decisão pendente. Exemplo: “O requisito aprovado dá prévia da sala antes de entrar; a build mostra a prévia só depois de entrar. Desvio observado; falta evidência para chamar de regressão.”

Não altere arquivos, aprove mudanças, teste o jogo ou publique.
