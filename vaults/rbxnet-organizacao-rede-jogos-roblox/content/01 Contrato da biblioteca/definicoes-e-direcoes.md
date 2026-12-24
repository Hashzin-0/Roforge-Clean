# Escolher o tipo da mensagem

Um aviso de mudança de rodada pode ir do servidor para a interface do jogador sem exigir uma resposta. Uma consulta tem outro contrato: além de declarar a operação, é preciso indicar quem fornece a resposta. A tabela de definições do RbxNet torna essas escolhas visíveis antes de procurar o membro pelo nome. No guia da versão fixada, o objeto que encontra o remoto no servidor não é o mesmo que se usa no cliente. Revise direção e retorno ao migrar um trecho de uma camada para a outra.

## Sobre esta edição

Material documental baseado na revisão [`2bf452561`](https://github.com/roblox-aurora/rbx-net/blob/2bf452561f7050fed486d1aa83766a4a7507788b/docs/docs/api/net-definitions.md), de **Jonathan Holmes e colaboradores de RbxNet**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MIT](https://github.com/roblox-aurora/rbx-net/blob/2bf452561f7050fed486d1aa83766a4a7507788b/LICENSE); o texto da licença acompanha o cofre em `LICENCA-MIT.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Leitura da fonte

This namespace is for the Definitions feature.

### Definitions.Create(definitions)

Function
- Parameters
- `remotes` An object of remote definitions. See definitions for usage.
- `globalMiddleware` (optional) A collection of _global middleware_ to apply to all remotes in this definition
- Returns a DefinitionsCreateResult

Example

### Definitions.ServerFunction&lt;Server&gt;(...)
Definition function for creating a `FunctionDefinition`

### Definitions.ServerToClientEvent&lt;ServerArgs&gt;(...)
Definition function for creating an `ServerEventDeclaration`
### Definitions.ClientToServerEvent&lt;ClientArgs&gt;(...)
Definition function for creating an `ClientEventDeclaration`
### Definitions.BidirectionalEvent&lt;ServerArgs, ClientArgs&gt;(...)
Definition function for creating an `BidirectionalEventDeclaration`
### Definitions.ServerAsyncFunction&lt;Server&gt;(...)
Definition function for creating an `ServerAsyncFunctionDefinition`
### Definitions.Namespace(definitions)
Creates a group of definitions (returns `DeclarationNamespace`)

## DefinitionsCreateResult&lt;T&gt;
Contains the definition builders for a given definition (returned using `Create` in Net.Definitions)

### Server
A ServerDefinitionBuilder object.
### Client
A ClientDefinitionBuilder object.

## ServerDefinitionBuilder&lt;T&gt;
Contains all the definition builders for server-side events and functions.

### Get(name)
Will get the specified event by name, and return it. The returned object will be the type provided in the definition.

### OnFunction(name, callback)
Similar to `Get` but only works on events, and is pretty much a shortcut for `Get(name).SetCallback(callback)`
### OnEvent(name, callback)
Similar to `Get` but only works on events, and is pretty much a shortcut for `Get(name).Connect(callback)`
### GetNamespace(name)
Gets a child namespace under this namespace

## ClientDefinitionBuilder&lt;T&gt;
Contains all the definition builders for server-side events and functions.

### Get(name)
Will get the specified event by name, and return it. The returned object will be the type provided in the definition.

Gets the specified remote definition and gets the client version of the event/function/asyncfunction

### OnEvent(name, callback)
Similar to `Get` but only works on events, and is pretty much a shortcut for `Get(name).Connect(callback)`

### OnFunction(name, callback)
Similar to `Get` but only works on events, and is pretty much a shortcut for `Get(name).SetCallback(callback)`

### GetNamespace(name)
Gets a child namespace under this namespace

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
