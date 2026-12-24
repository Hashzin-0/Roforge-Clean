# Roblox events

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Daniel P H Fox (Elttob). Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/docs/tutorials/roblox/events.md).

[[00 Start Here/Home|Voltar ao índice]]

`OnEvent` is a function that returns keys to use when hydrating or creating an
instance. Those keys let you connect functions to events on the instance.

```lua
local button = scope:New "TextButton" {
    [OnEvent "Activated"] = function(_, numClicks)
        print("The button was pressed", numClicks, "time(s)!")
    end
}
```

-----

## Usage

`OnEvent` doesn't need a scope - import it into your code from Fusion directly.

```lua
local OnEvent = Fusion.OnEvent
```

When you call `OnEvent` with an event name, it will return a special key:

```lua
local key = OnEvent("Activated")
```

When that key is used in a property table, you can pass in a handler and it will
be connected to the event for you:

```lua
local button = scope:New "TextButton" {
    [OnEvent("Activated")] = function(_, numClicks)
        print("The button was pressed", numClicks, "time(s)!")
    end
}
```

If you're using quotes `'' ""` for the event name, the extra parentheses `()`
are optional:

```lua
local button = scope:New "TextButton" {
    [OnEvent "Activated"] = function(_, numClicks)
        print("The button was pressed", numClicks, "time(s)!")
    end
}
```
