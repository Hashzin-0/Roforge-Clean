# O cronômetro representa a volta atual ou tudo desde que o servidor abriu?

Num desafio de entrega, um estágio precisa ficar ativo por alguns segundos, depois ceder lugar ao próximo. O tutorial mostra a passagem de dados ao estado, o reinício do contador na entrada e o avanço com o tempo transcorrido de cada atualização. O intervalo da fase é uma medida em relação à sua entrada, não à inicialização do servidor.

Quando uma fase é revisitada, decida se o contador deve continuar ou recomeçar. Para o exemplo do desafio, a primeira entrega de cada volta recebe o intervalo completo. Se o contador da volta anterior continua preenchido, a condição que observa o tempo pode disparar logo na entrada e ocultar o motivo do erro atrás de um aviso visual rápido demais.

Revise a mesma fase em duas voltas consecutivas e observe o contador logo na primeira atualização e imediatamente antes da transição. Compare a linha do tempo do jogo com a apresentação ao jogador. A atualização pode chegar em passos desiguais; contar quantas vezes ela foi chamada não substitui medir o tempo decorrido para essa regra.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **prooheckcp e colaboradores de RobloxStateMachine**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 2f7113a1e](https://github.com/prooheckcp/RobloxStateMachine/blob/2f7113a1e7741c4ad55ce59990203c4c54d21392/docs/tutorial/ChangeData.md); seções de referência: Sending Data / reinício em OnEnter; Sending Data / deltatime em OnHeartbeat. [Licença da fonte e desta edição: MIT](https://github.com/prooheckcp/RobloxStateMachine/blob/2f7113a1e7741c4ad55ce59990203c4c54d21392/license). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
