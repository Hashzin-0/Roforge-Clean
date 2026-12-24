# O módulo entrega duas informações ou um único recipiente?

Uma rotina da interface entrega o identificador de uma prévia e suas medidas. Em TypeScript, a aparência da assinatura pode lembrar duas formas de resultado. O guia para roblox-ts distingue LuaTuple de uma tupla comum: no Luau emitido, a primeira pode retornar múltiplos valores; a segunda retorna uma tabela. Guardar o resultado em uma variável ou repassá-lo diretamente também pode mudar a forma sob a qual ele é recebido.

Quando outro módulo lê apenas a primeira informação, verifique se ele recebe dois valores em um retorno direto ou uma tabela com dois campos. Não resolva a diferença apenas com uma afirmação de tipo, que pode esconder o contrato da implementação. O guia recomenda verificar a forma de retorno do callback do lado de quem fornece e de quem consome, especialmente em assinaturas genéricas.

Para revisar uma migração, acompanhe uma chamada concreta em três situações: repasse direto, armazenamento e consumo nos módulos seguintes. Se um valor opcional depende de sua posição, compare também a quantidade de retornos. Uma assinatura legível não substitui observar como o valor é emitido e chega ao Roblox.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Equipe roblox-ts e colaboradores**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão d85099312](https://github.com/roblox-ts/roblox-ts/blob/d8509931256e1a58575dbde0960892b07d0750a3/docs/compiler.md); seções de referência: Value Counts, Truthiness, and Indexing; LuaTuple return types. [Licença da fonte e desta edição: MIT](https://github.com/roblox-ts/roblox-ts/blob/d8509931256e1a58575dbde0960892b07d0750a3/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
