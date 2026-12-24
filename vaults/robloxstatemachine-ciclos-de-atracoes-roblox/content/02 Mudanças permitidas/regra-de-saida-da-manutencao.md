# O temporizador liberou a mudança, mas a atração pode sair deste estado?

Um elevador de passeio só deve voltar a receber jogadores depois de encerrar a manutenção. Mesmo que uma contagem tenha terminado, a equipe pode precisar impedir a saída por uma regra do jogo. A documentação da biblioteca oferece uma decisão no estado atual sobre qual novo estado aceita. O exemplo ilustra duas situações: permitir um destino específico ou impedir todas as mudanças enquanto a regra permanecer ativa. O comportamento padrão descrito é permitir a mudança.

Separe a indicação de que um destino foi solicitado da decisão de que ele é permitido agora. Mudar o letreiro para “aberto” quando a transição ainda foi rejeitada confunde quem espera na fila. Se existem ações com finalidades diferentes, documente um caminho legítimo de reabertura para não transformar a proteção temporária em um estado sem saída.

Num roteiro de revisão, tente a transição no modo normal, em manutenção e após a liberação. Registre o estado que ficou ativo e a mensagem exibida. Um aviso verbal de manutenção não demonstra que o estado do jogo permaneceu protegido pela própria regra.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **prooheckcp e colaboradores de RobloxStateMachine**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 2f7113a1e](https://github.com/prooheckcp/RobloxStateMachine/blob/2f7113a1e7741c4ad55ce59990203c4c54d21392/docs/AdvancedConcepts/stopStateTransition.md); seções de referência: Stop State Transition / CanChangeState; Destino permitido; Comportamento padrão. [Licença da fonte e desta edição: MIT](https://github.com/prooheckcp/RobloxStateMachine/blob/2f7113a1e7741c4ad55ce59990203c4c54d21392/license). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
