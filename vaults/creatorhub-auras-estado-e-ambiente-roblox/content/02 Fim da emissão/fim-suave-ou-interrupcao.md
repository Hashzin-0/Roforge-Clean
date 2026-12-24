# A cauda é memória visual ou um estado errado?

Na bancada de calibragem, coloque a emissão sobre um Attachment no núcleo em vez de espalhá-la pelo volume inteiro da carcaça. Use um emissor de sustentação para calibrando; a placa e o núcleo dizem pronta imediatamente, e o brilho antigo perde opacidade durante a própria vida. Uma cauda breve ajuda a perceber que a calibração acabou, mas não pode parecer que a máquina continua ativa. Comece com uma vida aproximada de meio segundo no protótipo e ajuste pelo tempo observado, não como valor universal.


Planeje dois finais distintos. Na passagem concluída, desabilite a emissão contínua e deixe os elementos existentes expirarem. Na interrupção (a bancada foi descarregada ou recolhida), desabilite a emissão e limpe as partículas com Clear; se o mesmo visual for reutilizado, confirme a tela vazia antes de ligar outra leitura. Mantenha um pulso opcional separado da camada contínua: Emit pode emitir um pulso explícito mesmo com a emissão contínua desabilitada. Não use a contagem de partículas restantes como fonte de verdade do estado.


Monte uma grade de registros com quatro linhas: conclusão normal, cancelamento no meio, nova calibração antes de a cauda sumir, e cancelamento fora da vista. Para cada linha, anote o texto mostrado na placa, leitura no instante da transição e leitura depois de uma vida completa. Compare a qualidade gráfica mais baixa com a mais alta. Se o retorno rápido parecer conclusão duplicada, limpe a camada de sustentação antes de reaproveitá-la ou retire o pulso. Qualquer foto da grade é evidência a produzir no projeto; este cofre não inclui resultado de playtest.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/effects/particle-emitters.md); seções de referência: Lifetime; Rate; Transparency; Other properties. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[03 Campo de vento/deriva-ambiental-separada|As partículas se afastam, mas o estado fica no lugar?]].
