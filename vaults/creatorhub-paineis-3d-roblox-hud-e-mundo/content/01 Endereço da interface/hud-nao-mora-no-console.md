# O botão acompanha a pessoa ou faz parte do lugar?

Na bancada proposta, crie uma maquete de embarcação com um console de inspeção na oficina. O console pertence ao cenário; a ficha da embarcação pertence ao jogador. Coloque o botão “Abrir ficha” dentro de um ScreenGui pessoal. Ele deve continuar acessível longe da oficina e quando uma parede esconde o console. A superfície do console é outra representação: use SurfaceGui voltado para a Face da peça. Se o console tiver botão interativo, o SurfaceGui deve estar na hierarquia PlayerGui (por exemplo, clonado de StarterGui), apontar pelo Adornee para a BasePart do console e a peça-alvo precisa permitir consulta em CanQuery. Fazer a imagem aparecer na peça não é prova de entrada funcionando.

Faça o primeiro teste sem um script de alternância: compare inscrições de leitura no painel de mundo e botão no HUD. Depois teste a interação do mundo diante da face, por trás de uma divisória e afastando a câmera. Não use AlwaysOnTop para transformar a superfície em HUD: AlwaysOnTop determina oclusão visual, e MaxDistance trata visibilidade em função da câmera. A regra de onde o jogo deixa interagir com o console é outra decisão. Se o painel estiver visível mas não reagir, verifique hierarquia, Adornee, Face e CanQuery antes de reconstruir o visual.

Na ficha de revisão, marque tipo de suporte (pessoal ou cenário), função, dono local da entrada e reação esperada quando a peça sair da vista. Fechar a ficha pessoal não desativa o console. Retirar o console não remove o botão geral do HUD. São saídas independentes para o mesmo conteúdo, não a mesma árvore de instâncias deslocada entre dois lugares.

## Origem e licença desta nota

Adaptação editorial em português, com exercício original do Roforge. Fonte: **Roblox Creator Documentation Contributors**, [documentação oficial](https://create.roblox.com/docs/ui/in-experience-containers) e [fonte fixada em 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/ui/in-experience-containers.md); seções: Surface UI; Occlusion mode; Distance visibility. [Prosa e edição sob CC BY 4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Texto integral da licença em LICENCA-CC-BY-4.0.txt. A nota não reproduz exemplos de código nem comprova testes no Roblox Studio.

[[00 Start Here/Home|Índice da coleção]] · Próxima leitura: [[02 Maquete no HUD/viewport-nao-e-interface-interativa|O que a câmera de prévia desenha e onde a pessoa interage?]]
