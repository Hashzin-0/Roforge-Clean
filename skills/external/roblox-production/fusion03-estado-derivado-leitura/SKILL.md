---
name: fusion03-estado-derivado-leitura
description: "Isole dependências reativas e efeitos assíncronos quando a aba de missões não atualiza com Computed, use e peek no Fusion 0.3."
---

# Corrigir estados derivados que não atualizam

## Quando usar

A lista de missões está correta ao abrir, mas a legenda permanece velha ao trocar o filtro ou receber um avanço. O caminho tem um `Computed` do Fusion 0.3; antes de inserir timers, descubra o que ele realmente observa.

## Procedimento

1. Desenhe o fluxo **snapshot confirmado → valores locais → seleção/filtro → texto visível**. Liste para cada entrada se mudar seu valor deve atualizar a saída. Somente as leituras que precisam gerar nova avaliação entram com `use`; `peek` é leitura pontual, útil no diagnóstico e intencionalmente não cria dependência.
2. Em cada ramo, leia com `use` os estados de que aquele ramo precisa. Não leia dados que não importam ao ramo só para compensar uma atualização perdida. Verifique que a interface consome a saída; o Fusion pode postergar ou evitar cálculos sem consumidor.
3. Faça a avaliação terminar sem espera. Consultas ao servidor, passagem de tempo e outros efeitos ficam fora do cálculo. A parte que recebe a resposta é responsável por publicar um snapshot novo e válido; o texto não decide se uma missão foi concluída.
4. Se a avaliação precisar criar recursos específicos de seu resultado atual, ela deve usar o escopo entregue ao callback, não o escopo que contém o próprio Computed. O primeiro é limpo na reavaliação; o segundo acumularia recursos durante a vida da tela.

## Caso de verificação proposto

Selecione “ativas” ou “concluídas” e altere, uma por vez, a contagem usada e a contagem que o ramo ignora. A legenda deve acompanhar a contagem relevante sem exigir reabertura e o ramo deve voltar a acompanhar a outra contagem quando selecionado. Atrase a carga e confirme que o estado pendente aparece sem a função derivada bloquear. Use a saída visível como prova principal: quantidade de reavaliações internas não é contrato do componente.

## Origem

Guia documental para projetos que já usam Fusion 0.3. Veja [fontes e mudanças](SOURCE.md) e a [licença MIT](LICENSE.txt). A verificação descrita é proposta, sem instalação, script executável ou sessão de Studio embutida.
