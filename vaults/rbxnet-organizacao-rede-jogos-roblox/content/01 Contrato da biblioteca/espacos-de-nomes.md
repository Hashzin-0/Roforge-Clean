# Separar equipamento de inventário

A documentação divide inventário e equipamento em espaços de nomes que pertencem a uma definição principal. Isso evita misturar duas operações com o mesmo nome em telas diferentes, sem exigir um único arquivo cada vez maior. Imagine um painel de acessórios e outro de itens consumíveis: ler apenas a última parte do nome não permite distinguir os dois. Consulte primeiro o domínio, depois o membro, e mantenha o mesmo caminho nos pontos de leitura do cliente e de atendimento do servidor.

## Sobre esta edição

Material documental baseado na revisão [`2bf452561`](https://github.com/roblox-aurora/rbx-net/blob/2bf452561f7050fed486d1aa83766a4a7507788b/docs/docs/definitions/03-namespacing.md), de **Jonathan Holmes e colaboradores de RbxNet**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MIT](https://github.com/roblox-aurora/rbx-net/blob/2bf452561f7050fed486d1aa83766a4a7507788b/LICENSE); o texto da licença acompanha o cofre em `LICENCA-MIT.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Leitura da fonte

As your game grows, so too will your definitions file. To better organize your networking definitions, RbxNet introduces a concept called "Namespaces".

Namespaces are like sub-definitions. They can also be stored in separate files to be included in the main definition file.

## Creating a namespace
Going by our previous example, say we want to separate up inventory and equipment remotes into separate files:

Then simply, if you want to do the same fetch:

## Usage from the server

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
