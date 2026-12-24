# O que a câmera de prévia desenha e onde a pessoa interage?

No ScreenGui pessoal, desenhe a ficha como UI nativa. Reserve uma área central de ViewportFrame para a cópia geométrica da pequena embarcação; atribua uma câmera própria em CurrentCamera e enquadre a proa e o convés. Os botões “Virar”, “Medidas” e “Fechar” ficam na composição do HUD, ao lado da prévia e no mesmo contêiner de UI externo. Eles não têm de depender de clicar na geometria nem de se reproduzir um console do mundo na maquete. Pode haver aparência de painel em perspectiva, mas a comparação do treino usa uma prévia 3D e ações de tela explícitas.

Compare a peça da oficina, o modelo isolado e a ficha completa. A prévia tem iluminação própria; use Ambient para ajustar a leitura da maquete. O ViewportFrame não reproduz sombras e pós-processamento da cena como se fosse a câmera do jogo, então julgue legibilidade e enquadramento, não equivalência de render. Se o briefing exigir mostrar o acabamento do console dentro da prévia, teste separadamente a representação desejada na versão do Studio e defina um tratamento visual de reserva, sem prometer que todo SurfaceGui dentro do conteúdo renderizado funcionará e receberá entrada.

Caso de revisão: altere apenas o ângulo da câmera da prévia. A visão do jogador no mapa, a posição do controle de sair e o estado de seleção dos botões não devem mudar. Em seguida repita com a ficha reaberta e confirme que existe uma única maquete visível. Anote se o problema observado é enquadramento, iluminação, informação ausente ou entrada; são correções diferentes.

## Origem e licença desta nota

Adaptação editorial em português, com exercício original do Roforge. Fonte: **Roblox Creator Documentation Contributors**, [documentação oficial](https://create.roblox.com/docs/reference/engine/classes/ViewportFrame) e [fonte fixada em 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/ViewportFrame.yaml); seções: ViewportFrame.CurrentCamera; ViewportFrame.Ambient. [Prosa e edição sob CC BY 4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Texto integral da licença em LICENCA-CC-BY-4.0.txt. A nota não reproduz exemplos de código nem comprova testes no Roblox Studio.

[[00 Start Here/Home|Índice da coleção]] · Próxima leitura: [[03 Espaço e proporção/escala-do-hud-e-da-face|Como trocar de formato sem esticar controles ou a maquete?]]
