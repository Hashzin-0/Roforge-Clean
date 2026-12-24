# Um arranjo antigo acabou de carregar; ele ainda vale?

Trate a conclusão do carregamento como evidência de obtenção, não como ordem para tocar a faixa. Guarde a revisão dos pedidos: um pedido de observação pode estar carregando quando a travessia volta ao percurso livre; a conclusão da observação atrasada não deve parar a trilha estável. A referência do ContentProvider distingue chamar PreloadAsync, receber o estado final por recurso e o método voltar após processar todos. O término da chamada, sozinho, não comprova que todos os itens tiveram êxito.


Selecione apenas o arranjo que pode entrar logo, sem bloquear o jogo esperando toda a biblioteca. Na revisão, anote resultado de carregamento e prontidão do player separadamente. Se o pedido já não é o mais recente, ignore a conclusão para fins de reprodução. Se o pedido ainda vale mas a janela passou, mantenha a camada atual ou o silêncio decidido pelo jogador e escolha outra janela somente quando o destino estiver pronto. Se já havia uma ação de áudio agendada e a revisão mudou antes de executar, retire aquela ação pendente; cancelar uma espera de áudio não equivale a desligar a trilha que está tocando.


| Sequência simulada | Comportamento esperado do arranjo |
| --- | --- |
| A → B, B demora, A volta a ser o destino | Uma confirmação tardia de B não inicia B |
| A → B, recurso B falha | A continua se possível; não há tentativa de tocar recurso falho |
| A → B, recurso B fica pronto após a janela | Aguarda oportunidade nova, se B ainda for o pedido atual |
| B está pronto e agendado, mas C substitui B antes do início | B não toca após o descarte da reserva; C tem sua validação própria |


As linhas acima são critérios de aceitação, não uma gravação nem um resultado de teste. Este cofre não traz arquivos sonoros, IDs ou código de reprodução.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/ContentProvider.yaml); seções de referência: ContentProvider:PreloadAsync; ContentProvider:GetAssetFetchStatus. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[01 Relógio local/mixador-nao-e-o-quadro|O pedido chegou em um quadro; quando deve ser ouvido?]].
