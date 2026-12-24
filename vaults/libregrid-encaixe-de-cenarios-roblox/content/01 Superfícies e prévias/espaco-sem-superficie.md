# A prévia perdeu a superfície: ela ainda pode ser confirmada?

Num jogo de decoração, o usuário movimenta um banco por uma sala e aponta para o céu aberto ao passar pela varanda. A documentação de LibreGrid descreve que a consulta pode não encontrar superfície e não devolver uma posição útil. Também dá controle sobre as superfícies detectadas e sobre a possibilidade de alinhar o objeto a uma face inclinada.

Mostre o estado atual da consulta, não apenas a última posição em que houve acerto. Se a prévia conservar a posição anterior para que o usuário entenda a transição, mantenha-a distinta de uma posição aceita agora. O retorno da última consulta não significa que todos os limites da sala foram verificados. Para decidir se o móvel cabe, a aplicação ainda precisa conhecer suas próprias regras de ocupação.

Revise o caminho chão, borda, céu e chão novamente. Registre quando a prévia é visível e quando a colocação seria permitida. Isso evita transformar a ausência de uma superfície em autorização involuntária na última célula válida.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **hazel e colaboradores de LibreGrid**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão ded6e9370](https://github.com/completelyhazel/LibreGrid/blob/ded6e9370f209342169b2def4d7b3a780bf1b40e/usage.md); seções de referência: LibreGridConfiguration; GetCFrameFromRay; GetCFrameAtMousePosition. [Licença da fonte e desta edição: MIT](https://github.com/completelyhazel/LibreGrid/blob/ded6e9370f209342169b2def4d7b3a780bf1b40e/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
