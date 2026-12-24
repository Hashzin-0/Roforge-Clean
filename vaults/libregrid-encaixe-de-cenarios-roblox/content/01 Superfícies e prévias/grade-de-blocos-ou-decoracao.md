# A grade do bloco não é a regra de todas as peças

Um jogo tem dois modos de construção. No primeiro, os blocos de parede seguem módulos regulares e se alinham entre si. No segundo, os bancos da praça só podem ser posicionados no piso. Os exemplos de LibreGrid trabalham essas duas intenções separadamente: um enfatiza posições que são múltiplos do tamanho da grade, outro seleciona a orientação das superfícies aceitas. A mesma precisão numérica não substitui a regra que decide onde o banco pode ficar.

Antes de usar a mesma configuração para todos os itens, separe os que têm tamanho conhecido e precisam fechar vãos dos que precisam respeitar tipos de superfície. Uma placa, por exemplo, pode ser feita para parede; um banco não. Registre essa distinção na interface em vez de deixar o jogador descobrir a regra ao perder a prévia.

Compare, num canto de teste, um bloco modular contra um banco mais largo que uma célula. A parede deve conservar o padrão dos blocos e o banco precisa manter sua regra de uso no piso. É possível estar alinhado à grade e ainda estar na superfície errada.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **hazel e colaboradores de LibreGrid**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão ded6e9370](https://github.com/completelyhazel/LibreGrid/blob/ded6e9370f209342169b2def4d7b3a780bf1b40e/uses.md); seções de referência: 3D Studio-like placement system; Minecraft-ish block placement system; 2D Furniture placement system. [Licença da fonte e desta edição: MIT](https://github.com/completelyhazel/LibreGrid/blob/ded6e9370f209342169b2def4d7b3a780bf1b40e/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
