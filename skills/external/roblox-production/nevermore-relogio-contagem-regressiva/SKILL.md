---
name: nevermore-relogio-contagem-regressiva
description: "Converta um prazo autoritativo em apresentação local sem misturar relógio ainda não sincronizado, duração e autorização da fase Roblox."
---

# Manter contagem regressiva coerente quando o jogador entra tarde

## Quando usar

Num desafio cooperativo de fotografia, quem entra no meio recebe um contador cheio ou vê o cronômetro zerar antes dos outros. O servidor muda de fase por prazo; o HUD exibe uma estimativa visual, mas não autoriza nenhuma jogada.

## Procedimento

1. Transmita um identificador da fase e a hora absoluta de término **na mesma base do relógio escolhido**. Se o projeto já usa `TimeSyncService`, o cliente calcula tempo restante com o relógio sincronizado, não desconta a duração a partir do recebimento. Não misture o deadline desse relógio com horário Unix ou com outras funções de tempo sem verificar as origens.
2. Trate `GetSyncedClock` sem resultado como estado pendente. Mostre uma indicação conservadora no HUD. Uma espera pela sincronização pertence a trabalho separado e cancelável pelo contexto de tela, não ao trecho que desenha todo quadro.
3. Quando chegam a revisão da fase e o relógio pronto, descarte qualquer resposta da fase anterior. Represente zero sem negativos, sem conceder prêmios ou confirmar fim localmente; isso é decisão do servidor. Se a hora estimada for refinada, escolha conscientemente como evitar que uma animação de contagem mostre o sentido errado.
4. Ao comparar com um projeto que usa um relógio nativo do Roblox, escolha uma base única para o contrato. Não combine as duas só para ocultar um atraso de inicialização.

## Caso de verificação proposto

Use um cliente presente desde o início e outro que entra com atraso. Force o segundo a receber o prazo antes do relógio e depois teste a ordem inversa. Ambos convergem para um restante compatível com o prazo, dentro da tolerância definida sob latência; nenhum aprova a mudança de fase por conta própria. Repita se a rodada mudar enquanto a sincronização ainda está pendente.

## Origem

[Autoria, proveniência e mudanças](SOURCE.md) · [Licença MIT](LICENSE.txt). Sem scripts embutidos; o caso é proposto e não foi executado no Studio.
