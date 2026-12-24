---
name: focusnav-propagacao-editor-da-grade
description: "Revise captura, fase do alvo e propagação de ações direcionais para que editar um valor não aponte a seleção para outro card."
---

# Evitar que um controle filho também mova a grade Roblox

## Quando usar

O ajuste de volume está em uma grade de preferências. Quando o usuário pressiona direita, o valor muda e a seleção também vai para outro card. Em outro caso, ninguém recebe a próxima direção depois de sair da edição. A auditoria deve identificar quem consome o evento sem alterar os controles reservados do Roblox.

## Procedimento

1. Trace o caminho da ação semântica a partir do objeto focado até seus contêineres. Diferencie **Capture** (ancestrais em direção ao alvo), fase no alvo e **Bubble** (subida de volta pelos ancestrais). Confira a fase escolhida para cada tratador, em vez de supor que ordem de registro é ordem de prioridade.
2. No estado “editar”, o controle local trata apenas as direções que mudam o valor. O contêiner não deve executar uma segunda ação para o mesmo evento já tratado. Use o cancelamento do evento (`event:cancel()`) na biblioteca somente quando o filho realmente assumiu aquele evento; não interrompa direções que a UI precisa usar para sair.
3. No estado “navegar”, devolva as direções ao contêiner. Defina a regra de borda do ajuste: ficar no limite ou entregar a direção à grade. Não misture as duas políticas no mesmo gesto.
4. Confirme que a entrada não chega também por navegação nativa ou binding paralelo. Parar o evento dessa biblioteca não é prova de que outro subsistema também parou. Vincule a seleção, modo e ação observada no próprio cenário de QA.

## Caso de verificação proposto

Na grade, pressione direita uma vez no modo navegar, uma vez no modo editar e uma vez no limite. Anote caminho, tratador que decidiu e reação. Deve haver um único resultado intencional por evento. Saia do modo editar e confirme que teclado e gamepad voltam a mover a grade sem prender o foco.

## Origem

[Referências, atribuição e alterações](SOURCE.md) · [Licença MIT](LICENSE.txt). Verificação proposta, sem instalar a biblioteca ou executar esta skill no Studio.
