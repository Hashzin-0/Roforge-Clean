# O efeito deve acontecer uma vez, no momento em que é esperado

Um editor de inventário calcula um identificador enquanto registra uma seleção. A compilação pode reorganizar como uma macro produz suas expressões no Luau, mas não deve mudar o que o código faz de observável. O documento do roblox-ts distingue um valor estável de uma operação que escreve, pode falhar ou produz um objeto novo. Mesmo quando o resultado da expressão não é usado, eliminar a própria operação poderia remover um efeito esperado.

Em uma revisão, separe o valor final e o percurso para chegar a ele. Uma prévia pode terminar com o nome esperado e ainda produzir dois registros em vez de um. Também pode guardar a seleção certa usando uma referência de outro instante. Investigue a ordem de leituras, mudanças e chamadas visíveis antes de atribuir uma diferença à interface ou à velocidade do Roblox Studio.

Como cenário de teste, compare o comportamento de uma versão com seleção estável e uma em que um callback muda a seleção no meio da operação. Registre tanto o resultado quanto o número e a ordem das notificações. O guia descreve análise conservadora e não promete otimização global.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Equipe roblox-ts e colaboradores**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão d85099312](https://github.com/roblox-ts/roblox-ts/blob/d8509931256e1a58575dbde0960892b07d0750a3/docs/macro-evaluation.md); seções de referência: Macro contract; Luau evaluation order; Verification. [Licença da fonte e desta edição: MIT](https://github.com/roblox-ts/roblox-ts/blob/d8509931256e1a58575dbde0960892b07d0750a3/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
