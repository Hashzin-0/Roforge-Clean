# A silhueta está errada ou o clipe está no rig incorreto?

Entregue a revisão em três estados rastreáveis: uma captura da pose neutra, um pequeno clipe de inspeção que dobra apenas uma asa e uma captura da volta ao repouso. No lugar de ensaio, mantenha uma cópia estática da mesma malha ao lado da cópia animada, ambas na mesma referência de tamanho. Não duplique o item do catálogo ao guardar as duas cópias do ensaio. Mantenha o nome e a hierarquia dos ossos na ficha de revisão para saber exatamente com qual rig o clipe foi feito.


Para reproduzir animações em jogo num rig que não contém Humanoid, a hierarquia documentada usa AnimationController com Animator como filho. Isso não obriga a encaixar um dragão ou outra criatura em R6 ou R15. A prova visual no Editor de Animação é separada da prova de reprodução em jogo: se a pose funciona no editor e a reprodução não começa no projeto, confira a hierarquia de reprodução, o clipe escolhido e se pertencem à mesma revisão antes de refazer skinning. Se o clipe reproduz mas dobra a asa contrária, compare a hierarquia e os canais da animação; se dobra a asa correta e amassa também o peito, volte à revisão de pesos.


Use critérios de aceite separados: o corpo deve ficar no enquadramento e voltar à pose prevista, a asa oposta não deve mudar durante o isolamento, e a representação estática não depende do clipe para ser reconhecível. Guarde um resultado separado para a prévia e para o teste do projeto. A nota não fornece asset publicado, scripts ou prova de runtime; descreve como localizar a origem de uma falha antes de alterar o modelo e a animação ao mesmo tempo.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/animation/using.md); seções de referência: Non-humanoids. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[03 Envelope físico/corpo-bloqueia-asa-visual|O que deve ocupar lugar físico sob a pele animada?]].
