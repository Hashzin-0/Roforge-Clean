---
name: creatordocs-trail-teleporte-limpo
description: "Distingue dissipação de limpeza imediata e impede que o rastro ligue a posição antiga ao destino após um salto descontínuo."
---

# Rastro sem ligação entre teleporte e respawn

## Quando usar

Um rastro precisa acompanhar o personagem durante corrida ou voo, mas uma linha atravessa o mapa depois de um teleporte, troca de corpo ou retorno a um checkpoint. Não use este fluxo para corrigir toda a textura de uma partícula. Peça as duas posições, a identidade dos dois attachments, o instante da troca e o comportamento visual desejado.

## Procedimento

1. Classifique a transição como movimento contínuo, parada com dissipação ou deslocamento descontínuo. Na parada normal, desligar `Enabled` impede novos segmentos; os anteriores continuam visíveis pelo restante de `Lifetime`. Não reduza a duração de todos os efeitos só para esconder o defeito no teleporte.
2. Para a descontinuidade, separe explicitamente três fases: impedir emissão, limpar o histórico existente com `Clear()`, e só então mover ou substituir o corpo. A limpeza atinge os segmentos já desenhados; sozinha não impede que outros apareçam no próximo movimento.
3. Restaure a emissão apenas com `Attachment0` e `Attachment1` válidos no mesmo corpo de destino e quando a mecânica voltar a pedir o rastro. Se o corpo antigo saiu de cena, descarte a referência em vez de reativá-la. Desabilitar e reabilitar sem essa fronteira não comprova que o salto foi isolado.
4. Compare em câmera lateral o fim suave de uma corrida e o corte imediato do checkpoint. Registre captura antes da troca, após o reposicionamento e no primeiro movimento real no destino. Em caso de falha, registre se a linha já existia antes de reativar o efeito.

## Caso de verificação proposto

O jogador corre na origem com um rastro longo, reaparece atrás de um obstáculo e dá dois passos. Esperado: não resta segmento junto ao checkpoint antigo após a limpeza, não há ponte cruzando o obstáculo e os passos novos voltam a produzir rastro. Repita com o efeito desligado antes da troca: deve permanecer desligado. Se só há um attachment e nenhuma captura do salto, reporte evidência insuficiente em vez de prometer correção.

## Origem e escopo

Consulte [fontes e mudanças](SOURCE.md) e a [licença](LICENSE.txt). Procedimento documental, sem ferramenta, instalação ou permissão de execução. O caso é proposto para verificação pelo desenvolvedor, não um resultado de Studio.
