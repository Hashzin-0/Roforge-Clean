# Remover do registro não significa necessariamente executar a limpeza

Uma prévia de item toca uma transição enquanto está no carrossel. Quando a tela de detalhes assume a mesma prévia, encerrar a animação seria diferente de transferir sua responsabilidade. Os comentários da API diferenciam remover uma entrada executando sua limpeza e retirar apenas o registro com RemoveNoClean. Essa segunda escolha não cria um novo dono automaticamente.

Ao projetar a transferência, registre o índice, quem deixou de ser dono e quem deverá finalizar o recurso. Sem esse terceiro dado, o antigo controlador para de cuidar dele e o novo não sabe que deveria fazê-lo. Para a substituição de um recurso no mesmo índice há outra distinção importante: o exemplo documentado de Add mostra que um índice já ocupado é removido antes de ser associado novamente. Não use a substituição como sinônimo de transferência sem limpeza.

Revise duas situações com resultados esperados opostos: cancelar a prévia ao abandonar o carrossel e mantê-la ao abrir os detalhes. Na primeira, conferir ausência de efeito remanescente faz sentido; na segunda, confira continuidade durante a troca e encerramento só quando o novo dono terminar. Nenhum trecho executável do módulo acompanha esta nota.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Validark, howmanysmall e colaboradores do Janitor**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 47acf39d7](https://github.com/howmanysmall/Janitor/blob/47acf39d7b265fad409e438e976affa9468ff0a2/src/init.luau); seções de referência: Documentação de Add; Documentação de Remove; Documentação de RemoveNoClean. [Licença da fonte e desta edição: MIT](https://github.com/howmanysmall/Janitor/blob/47acf39d7b265fad409e438e976affa9468ff0a2/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
