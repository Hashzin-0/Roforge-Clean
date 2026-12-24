# Quando um vizinho no disco vira filho no Studio

Imagine uma pasta Loja com um módulo principal e um catálogo abaixo dela. Dependendo do mapeamento do Rojo, o próprio diretório pode originar um ModuleScript. Uma referência a um arquivo vizinho do módulo principal no disco pode, assim, apontar para um filho no Studio. Subir sempre um nível na árvore produz uma conclusão errada nesse caso.

Se o projeto usa organização própria no DataModel, o sourcemap do Rojo fornece a correspondência entre o arquivo e a instância. Sem ele, a documentação descreve uma suposição de correspondência entre a estrutura no disco e a hierarquia no jogo. Ver a pasta certa no repositório não comprova que a instância estará naquele lugar durante o jogo.

O estilo de acesso gerado também importa. A consulta imediata pelo nome não tem a semântica de uma espera. O acesso semelhante a uma propriedade ainda pode colidir com o nome de uma propriedade da instância. Ao revisar, anote o nome do filho e a garantia de disponibilidade esperada; não tente corrigir hierarquia errada simplesmente trocando a consulta por uma espera.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **jeparlefrancais e colaboradores de darklua**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 83a3a9d0a](https://github.com/seaofvoices/darklua/blob/83a3a9d0a241fb193140807e4e77e81545f6f60d/site/content/docs/roblox-require-mode/index.md); seções de referência: With a Rojo Sourcemap; Without a Rojo sourcemap; Indexing Style. [Licença da fonte e desta edição: MIT](https://github.com/seaofvoices/darklua/blob/83a3a9d0a241fb193140807e4e77e81545f6f60d/site/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
