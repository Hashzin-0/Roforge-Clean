# Store

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Roblox e colaboradores de Rodux. Licença do texto selecionado: Apache-2.0, conforme [aviso original](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/docs/introduction/store.md).
- **Escopo:** documentação da biblioteca na revisão fixada; trechos de instalação e componentes dinâmicos do site não acompanham a nota. Não é garantia universal de desempenho ou disponibilidade de versões posteriores.

[[00 Start Here/Home|Voltar ao índice]]

The `store` is comprised of three parts and is your main entry point for all things Rodux. It is created via [`Store.new`](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/docs/api-reference.md#storenew).

### State
This is the object that contains all of the data backing the business logic of your application. It is usually represented as a Lua table and it can be read via [`Store:getState`](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/docs/api-reference.md#storegetstate).

```lua
local exampleState = {
	myPhoneNumber = "15552345678",
	myFriends = {
		"Joe",
		"Cassandra",
	},
}
```

### Reducer
This is a pure function that takes in an `action` object and the current state of your `store` and outputs a new state in response to the `action`. Reducers are often broken down into many individual pure functions, each of which modifies one portion of the state. You provide your global `reducer` to the `store` during initialization via [`Store.new`](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/docs/api-reference.md#storenew). See the [[02 Mudanças previsíveis/reducers|Reducer]] page for more details.

### Dispatcher
This is the function of the `store` that handles incoming `action` objects and forwards them to your `reducer`. If you have applied any `middleware` to your `store`, the `middleware` will wrap this `dispatcher` function and reassign it such that the `action` will be passed through all of the `middleware` you provided to your `store` before forwarding the `action` object to the `reducer`. You can provide `middleware` to the `store` during initialization via [`Store.new`](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/docs/api-reference.md#storenew).

```lua
local store = Rodux.Store.new(function(action, currentState)
	-- The body of your reducer
end)

local state = store:getState()
```
