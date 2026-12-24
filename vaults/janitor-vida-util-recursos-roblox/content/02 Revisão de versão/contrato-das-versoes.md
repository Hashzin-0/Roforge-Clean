# Quando duas cópias do projeto fazem promessas diferentes

Um menu de inventário pede detalhes de uma prévia e troca de seleção antes da resposta. O projeto usa Janitor para acompanhar a operação pendente. Antes de assumir que um índice específico pode identificar cada operação, confira qual versão da biblioteca realmente acompanha aquele lugar. Nas notas da versão 1.18.0, os autores registram a adição de suporte a índice único em AddPromise; o registro da 1.17.0 descreve uma mudança de tipagem da mesma API, não essa adição de índice.

Um fluxo de revisão separa disponibilidade da operação, aceitação pelo verificador de tipos e comportamento da interface. Uma API existir nas notas de uma versão não significa que ela esteja disponível em uma cópia mais antiga embutida em outro projeto. Da mesma maneira, uma anotação de tipos correta não comprova que a seleção anterior foi cancelada ou que a tela ignora um resultado atrasado.

Para documentar a integração, guarde a revisão realmente usada, as duas seleções em ordem e o estado esperado depois de ambas terminarem. Se a prévia da primeira seleção ocupa a da segunda, registre o comportamento sem atribuí-lo automaticamente à biblioteca ou à rede. Não se trata de uma recomendação para instalar uma versão histórica.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Validark, howmanysmall e colaboradores do Janitor**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 47acf39d7](https://github.com/howmanysmall/Janitor/blob/47acf39d7b265fad409e438e976affa9468ff0a2/changelog.md); seções de referência: 1.17.0; 1.18.0. [Licença da fonte e desta edição: MIT](https://github.com/howmanysmall/Janitor/blob/47acf39d7b265fad409e438e976affa9468ff0a2/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
