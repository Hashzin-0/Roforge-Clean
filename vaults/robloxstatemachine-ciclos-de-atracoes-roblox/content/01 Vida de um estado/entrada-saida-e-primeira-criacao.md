# Reabrir a atração não é montar a atração pela primeira vez

Um carrossel virtual passa por preparação, passeio e desembarque. As luzes de “embarque” devem acender quando o ciclo reabre para o público, não somente quando o servidor cria a primeira atração. O tutorial de RobloxStateMachine distingue inicialização, entrada, processamento periódico e saída. Essas fases dão um lugar diferente para preparar um recurso, mostrar um estado e atualizar seu andamento.

Antes de ligar decoração e som, anote o que precisa existir desde a criação e o que precisa se repetir a cada visita ao estado. O letreiro pode existir desde o começo, mas sua indicação deve voltar a mudar a cada entrada. Quando a atração sai da preparação, verifique também se a indicação antiga deixa de valer. Uma ação inicial que funcionou na primeira volta não prova que o ciclo esteja completo.

Trace duas voltas da atração, com horários de entrada e saída e o aviso exibido ao jogador. Se a segunda volta entra no estado correto mas o letreiro não muda, compare o ponto que atualiza a cena. O material propõe uma revisão conceitual e não distribui código ou cenário de exemplo.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **prooheckcp e colaboradores de RobloxStateMachine**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 2f7113a1e](https://github.com/prooheckcp/RobloxStateMachine/blob/2f7113a1e7741c4ad55ce59990203c4c54d21392/docs/tutorial/States.md); seções de referência: States / OnInit; States / OnEnter; States / OnHeartbeat e OnLeave. [Licença da fonte e desta edição: MIT](https://github.com/prooheckcp/RobloxStateMachine/blob/2f7113a1e7741c4ad55ce59990203c4c54d21392/license). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
