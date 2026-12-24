# Qual arquivo a referência local escolheu?

Um módulo de loja menciona um item de catálogo pelo caminho relativo. Antes de procurar no Explorer do Studio, identifique o local do arquivo que faz a referência. Um caminho iniciado por ponto parte desse arquivo, não da raiz do projeto. Já um nome sem ponto ou barra inicial usa o primeiro segmento para encontrar uma origem configurada.

Se houver mais de uma possibilidade, a escolha segue uma ordem. No exemplo de um módulo chamado Oferta, podem coexistir um arquivo Oferta.luau e um diretório Oferta com um init.lua. Com o modo e a configuração padrão descritos pela fonte, a alternativa de arquivo com extensão Luau aparece antes da alternativa de entrada do diretório. Um teste que observa apenas o nome “Oferta” não distingue essas duas escolhas.

Para revisar um recurso que será levado ao Studio, registre quem faz a referência, qual foi o ponto de partida e qual arquivo venceu. Só então compare o caminho relativo com a posição final do ModuleScript. Se a equipe mudou o nome usado para módulos de pasta, a dedução baseada em init deixa de ser segura.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **jeparlefrancais e colaboradores de darklua**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 83a3a9d0a](https://github.com/seaofvoices/darklua/blob/83a3a9d0a241fb193140807e4e77e81545f6f60d/site/content/docs/path-require-mode/index.md); seções de referência: Path Resolution; Module Folder Name. [Licença da fonte e desta edição: MIT](https://github.com/seaofvoices/darklua/blob/83a3a9d0a241fb193140807e4e77e81545f6f60d/site/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
