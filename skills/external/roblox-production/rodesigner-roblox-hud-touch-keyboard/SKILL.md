---
name: rodesigner-roblox-hud-touch-keyboard
description: Desenha zonas do HUD sem bloquear joystick, salto, câmera nem teclado virtual; testa a restauração da interface após fechar entrada ou modal.
---

# Convivência do HUD com toque e teclado Roblox

Use quando inventário, chat ou campo de busca precisa conviver com os controles móveis. Este fluxo é para a disposição e interação, não uma matriz genérica de QA.

## Meça as zonas reais

1. No simulador, capture a área útil e as regiões de início do movimento, salto e arraste da câmera. Repita em tela alta com recorte e em tela baixa em paisagem. Não congele porcentagens medidas em um único aparelho.
2. Separe observação passiva de ação. Mostradores de moeda e progresso não devem capturar toque; botões que agem precisam ficar fora da zona usada para começar a caminhar, pular ou girar a câmera.
3. Defina explicitamente se o modal pausa o jogo ou só oculta o HUD secundário. Enquanto o modal está aberto, não deixe alvos invisíveis receberem toque por trás. Ao fechar, recupere visibilidade e foco no mesmo estado anterior.

## Contrato de entrada de texto

- Mantenha o campo focado e a ação essencial acima do teclado. Posicione o painel a partir do espaço restante, não do centro da tela total. Se usar OnScreenKeyboardPosition, normalize a posição do teclado e a posição do painel para o mesmo sistema de coordenadas antes de aplicar a correção.
- Recalcule depois de mudança de orientação, abertura/fechamento do teclado ou troca de foco. Volte à posição inicial quando o teclado some. Não altere toda a escala do HUD apenas por causa da digitação.
- Aceite quando for possível começar a andar junto de um contador, arrastar câmera sem toque roubado, abrir modal, digitar e confirmar, fechar o teclado e retornar ao controle. Verifique a ação com teclado na tela em um telefone real; o simulador pode não reproduzir a movimentação do teclado do sistema.

Este material não exige plugin, scripts de automação ou publicação.
