# Um snapshot de Luau não confirma sozinho que o jogo funciona

A equipe corrige um problema em que um inventário mostra um valor errado depois de compilar para Luau. O repositório separa verificações de diagnóstico, snapshots do código emitido e testes de comportamento do resultado. A aprovação de um snapshot responde se a geração seguiu a forma esperada. Não garante que a execução produziu o valor desejado nem que o código rodou nas condições da experiência.

Escolha evidência segundo o que pode ter falhado. Uma entrada inválida que deveria ser recusada é questão de diagnóstico. Uma ordem diferente de temporários pode aparecer na comparação de emissão. Um efeito que dispara mais de uma vez precisa de observação de comportamento. Se duas propriedades podem regredir, não substitua ambas por uma captura de texto.

Ao revisar uma mudança, deixe registrado se foi conferido o fonte TypeScript, a saída Luau ou o valor observado em execução. Os guias de contribuição também lembram que rodar um teste focado de snapshot não atualiza todo o artefato de execução. O roteiro é para ler e preparar casos representativos; não instala nem dispara o compilador.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Equipe roblox-ts e colaboradores**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão d85099312](https://github.com/roblox-ts/roblox-ts/blob/d8509931256e1a58575dbde0960892b07d0750a3/CONTRIBUTING.md); seções de referência: Running Tests; Writing Regression Tests. [Licença da fonte e desta edição: MIT](https://github.com/roblox-ts/roblox-ts/blob/d8509931256e1a58575dbde0960892b07d0750a3/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
