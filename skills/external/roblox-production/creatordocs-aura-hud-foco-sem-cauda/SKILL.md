---
name: creatordocs-aura-hud-foco-sem-cauda
description: "Monte um realce persistente e uma aura 2D decorativa; faça a transferência do foco entre cartões sem partículas antigas no destino."
---

# Aura de foco do HUD sem sobras ao trocar de cartão

Monte uma bancada de coleção com dois cartões vizinhos, A e B, uma opção de movimentação reduzida e uma indicação textual da seleção. A aura é enfeite local de foco, não confirmação de compra ou desbloqueio. Use uma camada fixa por cartão ou retorne a camada ao fundo antes de trocar de pai; não deixe o brilho cobrir nome e preço.

1. Em ScreenGui, hospede ParticleEmitter2D num GuiObject decorativo de cada cartão. Comece com a textura autorizada e uma frequência discreta: tire a emissão por completo e confirme que o contorno estático e o nome do cartão ainda comunicam o foco. Cheque a camada real renderizada em 16:9 e em tela estreita; propriedades em pixels podem exigir outra escala, ainda que o cartão acompanhe a janela.
2. Use o foco real da interface (GuiService.SelectedObject ou eventos correspondentes) para apresentar o estado de navegação, sem confundir passar o mouse, selecionar e confirmar. No cartão que perdeu o foco, pare a emissão e chame Clear() quando a leitura precisar mudar imediatamente. Enabled falso não apaga partículas já nascidas. Fique no cartão B sem mover nada e confira também o cartão A, não só o brilho atual.
3. Com ReducedMotionEnabled ligado, deixe o contorno e o rótulo estáticos e descarte a aura em movimento. Garanta que esse caminho funciona já na criação do HUD e ao alterar a preferência com o menu aberto. Ao reativar, retome só a aura do cartão que ainda tem foco, sem repetir a recompensa.
4. Teste teclado ou controle, toque e mouse em pares com o mesmo tema. Faça A → B → A em menos tempo que a vida máxima da partícula e, depois, feche e reabra o painel. Registre qual cartão recebeu o foco, quando foi limpo e se ainda é legível com a aura desativada.

**Erro que o teste revela:** aparece brilho em A após selecionar B, ou a aura em movimento é a única indicação. Não corrija apenas encurtando a vida das partículas; primeiro confira a transição e o sinal estático.
