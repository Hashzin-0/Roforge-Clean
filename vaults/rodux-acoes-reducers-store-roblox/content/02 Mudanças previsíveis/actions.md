# Actions

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Roblox e colaboradores de Rodux. Licença do texto selecionado: Apache-2.0, conforme [aviso original](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/docs/introduction/actions.md).
- **Escopo:** documentação da biblioteca na revisão fixada; trechos de instalação e componentes dinâmicos do site não acompanham a nota. Não é garantia universal de desempenho ou disponibilidade de versões posteriores.

[[00 Start Here/Home|Voltar ao índice]]

Whenever the `state` in your `store` needs to be updated in response to an event, you `dispatch` an `action` to your `store` with any relevant information required to make said update. An `action` is usually a Lua table with a `type` field. They are usually created via an action creator Lua module like the following:

```lua
local function ReceivedNewPhoneNumber(phoneNumber)
	return {
		type = "ReceivedNewPhoneNumber",
		phoneNumber = phoneNumber,
	}
end

return ReceivedNewPhoneNumber
```

We can then `dispatch` an `action` to our `store` via [`Store:dispatch`](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/docs/api-reference.md#storedispatch) like so:

```lua
local store = Store.new(function(currentState, action)
	-- The body of your reducer
end)

store:dispatch(ReceivedNewPhoneNumber("15552345678"))
```
**Info**
	In most cases your `action` will be sent directly to the `reducer` to be processed. However, if you specified any `middleware` when initializing your `store`, your `action` might also be processed by that `middleware`.

Additionally, Rodux provides a helper method called `makeActionCreator` to generate 'action creators'. These are a lot like the `ReceivedNewPhoneNumber` function above, except for two key differences:

* Instead of functions, action creators returned from `makeActionCreator` are callable tables that also include a `name` field.
* Action creators will automatically populate the `type` field of each action they create using their `name`.

We can define an action creator like this:

```lua
return makeActionCreator("ReceivedNewPhoneNumber", function(phoneNumber)
	return {
		phoneNumber = phoneNumber,
	}
end)
```

Since the `name` of the action creator populates the `type` of the actions it creates, we can use an action creators `name` to identify actions that were created by it. As we'll see in the Reducers section, this is helpful for determining which action we're processing:

```lua
local MyAction = require(MyAction)
...
if action.type == MyAction.name then
	-- change some state!
end
```
**Info**
	Actions are nothing more than tables with a `type` field, so there are many ways to generate them! If `makeActionCreator` doesn't work for your project, you can always generate actions and action creators however you like!
