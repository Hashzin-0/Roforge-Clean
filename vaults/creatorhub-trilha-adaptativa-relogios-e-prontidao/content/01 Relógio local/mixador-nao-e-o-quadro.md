# O pedido chegou em um quadro; quando deve ser ouvido?

Imagine que a música de uma travessia alterna entre percurso livre e observação de um fenômeno no céu. A mudança de estado visível só gera um pedido musical. Não use a hora em que o quadro foi desenhado como evidência de quando ocorreu a saída de áudio: o relógio GetMixerTime acompanha os blocos processados pelo próprio motor de áudio. Ele não começa necessariamente em zero e não mede a posição dentro da faixa. O valor usado para uma ação agendada de AudioPlayer deve estar no domínio do relógio desse mixador local.


Mantenha três observações distintas: o pedido recebido, o instante do mixador reservado e o ouvir no dispositivo. Se o mixador local indicou 314,25 s e a troca pretendida está meio segundo à frente, a reserva local é para 314,75 s. Isso não diz em que parte da faixa começa a reprodução. Determine a posição interna a partir da versão do arranjo no projeto e confira-a separadamente. Se o preparo consumir toda a antecedência, escolha a próxima oportunidade válida em vez de enviar uma reserva no passado. Não fixe a antecedência ilustrativa como recomendação geral de latência.


Em um ensaio, compare a troca com carga visual estável e sob queda de quadros, no mesmo dispositivo. Peça a gravação do resultado e anote o instante desejado e o desvio ouvido na reprodução; uma sequência visual lisa não prova transição musical correta. Agendar pelo mixador é uma escolha de tempo local, não uma garantia de decodificação, rede, latência da saída ou sincronia exata entre dois jogadores. Para distinguir esses problemas, siga as próximas duas notas.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/SoundService.yaml); seções de referência: SoundService:GetMixerTime. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[02 Chegada tardia/ancora-de-fase-do-estado|Quem entrou depois ouve o início ou o progresso do estado?]].
