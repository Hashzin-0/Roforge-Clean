---
name: creatordocs-paginacao-foco-ui
description: "Coordena UIPageLayout, foco de gamepad e estado da página em um painel com etapas."
---

# Paginação Roblox com foco por página

## Quando usar

Use em um painel com páginas irmãs e botões próprios de avançar e voltar. O objetivo é impedir que um controle fora da página ativa capture o foco ou que múltiplos gestos pulem etapas.

## Procedimento

1. Garanta um GuiObject irmão por página e ordens explícitas. Defina um identificador estável por página, separado de LayoutOrder e do índice visual. Use JumpTo com uma referência válida ao destino quando páginas puderem ser inseridas; não guarde o índice antigo como identidade.
2. Escolha um responsável por avançar. Com controles próprios, desligue GamepadInputEnabled, ScrollWheelInputEnabled e TouchInputEnabled nos canais em que o mesmo gesto já é tratado pela interface. Trate Circular como decisão de produto; use falso em fluxo sequencial de configuração.
3. Registre destino solicitado e página confirmada separadamente. Durante a transição, ignore duplicatas ou enfileire apenas o último destino válido. Observe CurrentPage e confirme foco somente quando a página correspondente estiver pronta; Stopped de uma animação anterior não autoriza selecionar um item de uma transição nova.
4. Preserve um alvo visitado por página se ele continuar selecionável. Se tiver sido removido, selecione o primeiro controle explícito da página. Ao fechar o painel, descarte conexões e restaure o foco ao acionador ainda ativo. Desligue seleção direcional de elementos que não pertencem à página confirmada.

## Verificação proposta

Monte uma sequência Inventário → Filtro → Resumo. Alterne por botão e pelo gamepad, cancele durante a animação e reabra depois de remover Filtro. Registre destino, página confirmada e alvo selecionado. Aceite apenas uma mudança por ação, sem foco em controles escondidos e sem perda do acionador ao fechar.
