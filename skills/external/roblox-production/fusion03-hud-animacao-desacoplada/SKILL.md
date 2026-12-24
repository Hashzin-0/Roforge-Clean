---
name: fusion03-hud-animacao-desacoplada
description: "Escolha Spring ou Tween para um medidor Roblox, teste inversões rápidas e desacople o valor animado de decisões ou redução de movimento."
---

# Animar HUD sem atrasar o estado do jogo

## Quando usar

Um medidor de energia recebe saltos e inversões durante o jogo. O jogador precisa ver quando uma ação ficou indisponível, mas a barra não deve piscar ou ficar atrás de atualizações acumuladas. O Fusion 0.3 está no projeto e a animação é somente de apresentação.

## Procedimento

1. Fixe dois valores separados: **energia confirmada** e **energia desenhada**. Textos sobre disponibilidade, decisões do jogo e validações devem usar a primeira. O valor desenhado pode chegar depois, com limites visuais entre vazio e cheio.
2. Use `Spring` quando o alvo muda com frequência e a continuidade de movimento importa. Ajuste velocidade e amortecimento olhando o caso de inversão, não só o de abertura. Use `Tween` quando o percurso tem duração e easing de design e não precisa acompanhar um alvo a cada atualização. Não enfileire uma nova animação inteira para cada mudança.
3. Limite o resultado usado pela geometria, sobretudo se a mola tiver ultrapassagem. Quando a UI deve comunicar imediatamente que a carga esgotou, troque também texto, contraste ou estado do botão a partir do valor confirmado; não sinalize só por movimento.
4. Respeite a opção de movimento reduzido do projeto com um caminho que usa diretamente o objetivo, sem depender do término da animação anterior. Mantenha a mesma lógica de acessibilidade e gameplay nos dois caminhos. Fixe a versão da biblioteca na revisão; este roteiro não migra interfaces 0.2 ou 0.4.

## Caso de verificação proposto

Aplique 80 → 12 → 45 → 0 no mesmo medidor, com intervalo curto. Registre a intenção de uso de uma habilidade entre a última atualização e a chegada visual a zero. O comportamento permitido segue o estado confirmado; a barra não extrapola seu contêiner, converge para zero e, com movimento reduzido, não conserva a posição animada anterior. Compare as duas opções sem afirmar tempos de quadro que não foram medidos.

## Origem

Guia documental para projetos que já usam Fusion 0.3. Veja [fontes e mudanças](SOURCE.md) e a [licença MIT](LICENSE.txt). A verificação descrita é proposta, sem instalação, script executável ou sessão de Studio embutida.
