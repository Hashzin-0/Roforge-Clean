---
name: focusnav-auditar-press-hold-release
description: "Teste press, hold e release no mesmo controle com o InputHandlers do Roblox, incluindo desmontagem e amostras sintéticas que não provam tempo real."
---

# Auditar ação curta e longa sem disparo duplo

## Quando usar

Uma ação curta abre o detalhe de um prêmio e manter o mesmo botão fixa o prêmio em favoritos. Depois de segurar e soltar, o painel abre mesmo assim. Pior: se a tela fecha durante a pressão, a animação de progresso aparece na tela seguinte.

## Procedimento

1. Liste resultados de início, toque curto, tempo completo, soltura após completar e cancelamento. Pressionar pode iniciar o feedback, mas não deve comprometer a ação curta antes de saber se o gesto será longo. Prefira um único tratador que conheça o ciclo.
2. No `handleInput`, confira o ramo mantido e a política `allowReleaseAfterHold`. No comportamento documentado, a soltura após concluir o gesto longo não aciona o callback de soltura por padrão. Não trate a opção como substituto para cancelar no fechamento da UI.
3. Mantenha o tratador estável enquanto a tela redesenha; recriá-lo entre pressionar e soltar pode perder a memória do evento. Ao perder contexto, retire feedback antigo e confirme a regra de cancelamento, inclusive para troca de dispositivo. Forneça uma alternativa visível de toque ou outro gesto quando manter pressionado for difícil.
4. Diferencie teste de ação e teste de tempo. O envio sintético com execução imediata serve para conferir destino e callback; não demonstra duração do hold, progresso ou sequência de soltura. Faça essa parte com entrada real ou simulador que preserve o tempo.

## Caso de verificação proposto

Teste soltar antes do limiar, manter até o limiar, soltar depois e fechar a interface antes de completar. Registre número de callbacks e estado final. Nenhuma tentativa deve abrir e fixar simultaneamente, o progresso some ao cancelar e a alternativa de toque alcança as mesmas opções.

## Origem

[Referências, atribuição e alterações](SOURCE.md) · [Licença MIT](LICENSE.txt). Verificação proposta, sem instalar a biblioteca ou executar esta skill no Studio.
