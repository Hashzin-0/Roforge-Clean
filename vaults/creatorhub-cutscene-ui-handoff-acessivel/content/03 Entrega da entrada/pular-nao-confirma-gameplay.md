# Soltar o mesmo botão não deve também ativar o jogo

Faça Pular ser uma ação com identidade distinta de Interagir, mesmo se ambas tiverem o mesmo botão físico do controle em fases diferentes. Enquanto a sequência está em andamento, mantenha o contexto da cena separado do contexto jogável: no Input Action System, Enabled controla a ativação do contexto, Priority controla a precedência e Sink só cobre entradas ligadas naquele contexto em relação aos contextos de menor prioridade. Não trate isso como um bloqueio global de eventos de outros sistemas. Inspecione callbacks diretos ou botões sobrepostos como mecanismos separados. PreferredBinding pode orientar a indicação do dispositivo, mas não substitui o texto Pular nem confirma se o gesto terminou.


Mantenha o primeiro gesto reservado à cena até que termine naquele dispositivo, antes de aceitar uma intenção equivalente no jogo. Se a fase mudar com um botão ainda pressionado, ignore a repetição e o soltar daquele mesmo gesto, depois permita a próxima pressão intencional. No toque, teste o dedo em cima de onde o HUD vai aparecer e verifique se o novo botão precisa de um toque novo. Não imponha um atraso geral por temporizador: no fim natural da cena, quem não mantém entrada conflitante deve poder agir logo. Coloque o foco inicial em um destino acessível depois que o comando da cena desaparecer, sem transformar a atualização de foco em ativação.


| Percurso de teste | Resultado a observar |
| --- | --- |
| Segurar Pular até o HUD aparecer | Nenhuma interação do jogo ocorre com a pressão herdada |
| Soltar em cima do primeiro botão e pressionar de novo | O soltar não confirma; a nova ação é aceita uma vez |
| Pular no controle e voltar a tocar na tela | A apresentação acompanha o dispositivo real, sem comando duplicado |
| Término natural, sem botão pressionado | A primeira ação de jogo é aceita sem esperar uma janela fixa |


Use essa ficha junto com o capítulo de área segura e o de objetivo: o jogador tem que poder ler e alcançar o destino também. A tabela é previsão de aceite, não resultado medido nem receita de execução; nenhum script ou plugin acompanha a coleção.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/input/input-action-system.md); seções de referência: Input contexts; Input actions; Input events; Context changes. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[01 Camadas e área segura/barras-nao-sao-controles|O enquadramento ocupa a tela; onde ficam as ações?]].
