# De onde vem e para onde volta a seleção ao fechar a ficha?

A abertura da ficha pode começar no botão fixo do HUD ou numa ação no console. Defina o primeiro destino de navegação dentro da ficha: por exemplo, “Medidas”. No gamepad, trate ficha e console como grupos de seleção intencionais. Deixe a maquete decorativa fora da sequência e ofereça um caminho explícito para “Fechar”. Na revisão, anote seleção anterior, atual e gatilho de abertura: a referência de GuiBase2d deixa inspecionar mudanças de seleção e o objeto anterior e novo por SelectionChanged. Um contorno visível ajuda a enxergar o foco, mas não prova que o botão acionado é o que está selecionado.

Ao fechar, devolva foco ao gatilho anterior apenas se ele ainda existir, estiver visível e for válido para a pessoa. Se o personagem se afastou do console enquanto a ficha estava aberta, devolva ao botão pessoal de abrir ficha. Ao remover a maquete, teste separadamente se a seleção dos controles continua útil, pois o ViewportFrame não deve ter sido o dono dela. Em toque, não simule uma troca de seleção como se fosse um clique; confirme que o botão visível realmente responde ao toque.

Faça três ensaios separados: abrir e fechar pelo HUD no gamepad; abrir pelo console e sair mantendo o console disponível; abrir pelo console, tirá-lo da vista e fechar. Repita a saída na janela estreita com os controles rearranjados. O mesmo caminho precisa acabar com um destino útil, não num objeto removido ou atrás da maquete. Observe a sequência, não só a captura final. Não há scripts nem configuração de controle instalados por este cofre.

## Origem e licença desta nota

Adaptação editorial em português, com exercício original do Roforge. Fonte: **Roblox Creator Documentation Contributors**, [documentação oficial](https://create.roblox.com/docs/reference/engine/classes/GuiBase2d/SelectionChanged) e [fonte fixada em 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/GuiBase2d.yaml); seções: GuiBase2d.SelectionGroup; GuiBase2d.SelectionChanged. [Prosa e edição sob CC BY 4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Texto integral da licença em LICENCA-CC-BY-4.0.txt. A nota não reproduz exemplos de código nem comprova testes no Roblox Studio.

[[00 Start Here/Home|Índice da coleção]] · Próxima leitura: [[01 Endereço da interface/hud-nao-mora-no-console|O botão acompanha a pessoa ou faz parte do lugar?]]
