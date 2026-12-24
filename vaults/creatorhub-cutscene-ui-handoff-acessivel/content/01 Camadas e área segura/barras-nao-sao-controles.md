# O enquadramento ocupa a tela; onde ficam as ações?

No exercício, uma abertura mostra uma estação sob chuva e explica por qual elevador começar a missão. Separe a imagem e as faixas decorativas, que podem chegar às bordas, da legenda, do objetivo e do botão Pular. Coloque decoração em um ScreenGui sem controles e mantenha os elementos que precisam ser lidos ou acionados em outro, com a área segura de interface principal (CoreUISafeInsets). Não aplique ScreenInsets.None ao contêiner com legenda, botão ou aviso de destino; um recorte da tela ou a barra do Roblox pode cobrir justamente o trecho necessário.


Use DisplayOrder para explicitar a ordem dos ScreenGui sobrepostos. Decida quais camadas existem em cada quadro: moldura mais controles na abertura; durante a troca, retire a moldura sem retirar o aviso; no primeiro quadro jogável, o HUD apresenta a tarefa e a camada temporária de comandos está desativada. Depois de entregar o aviso ao HUD, desligar Enabled no ScreenGui temporário evita deixá-lo processando entradas atrás da interface. Não suponha que o desenho na frente seja o único receptor de entrada. Confirme separadamente o contrato da ação no terceiro capítulo. Para quem usa uma transição sem deslocamento decorativo, preserve a mesma ordem de leitura e os mesmos controles, sem aguardar uma animação invisível.


Prove a montagem em uma tela estreita com recorte, outra sem recorte e uma tela larga, usando o mesmo conjunto de informações. Nas capturas de entrada, último quadro e primeiro quadro jogável, marque os limites da legenda e os quatro cantos do botão Pular. Se um botão sobreviver visualmente escondido sob o HUD ou a mensagem de missão estiver ilegível no primeiro quadro, registre um erro de transição mesmo se a câmera já voltou. As capturas são parte do ensaio proposto e não acompanham o cofre.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/ui/on-screen-containers.md); seções de referência: Container properties; Screen insets; Display order. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[02 Objetivo recuperável/legenda-nao-e-missao|Quem pulou a abertura consegue agir sem ter lido a legenda?]].
