# Light and dark theme example

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Daniel P H Fox (Elttob). Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/docs/examples/cookbook/light-and-dark-theme.md).

[[00 Start Here/Home|Voltar ao índice]]

This example demonstrates how to create dynamic theme colours using Fusion's
state objects.

-----

## Overview

```lua
local Fusion = --initialise Fusion here however you please!
local scoped = Fusion.scoped

local Theme = {}

Theme.colours = {
	background = {
		light = Color3.fromHex("FFFFFF"),
		dark = Color3.fromHex("222222")
	},
	text = {
		light = Color3.fromHex("222222"),
		dark = Color3.fromHex("FFFFFF")
	}
}

-- Don't forget to pass this to `doCleanup` if you disable the script.
local scope = scoped(Fusion)

Theme.current = scope:Value("light")
Theme.dynamic = {}
for colour, variants in Theme.colours do
	Theme.dynamic[colour] = scope:Computed(function(use)
		return variants[use(Theme.current)]
	end)
end

Theme.current:set("light")
print(peek(Theme.dynamic.background)) --> 255, 255, 255

Theme.current:set("dark")
print(peek(Theme.dynamic.background)) --> 34, 34, 34
```

-----

## Explanation

To begin, this example defines a set of colours with light and dark variants.

```lua
Theme.colours = {
	background = {
		light = Color3.fromHex("FFFFFF"),
		dark = Color3.fromHex("222222")
	},
	text = {
		light = Color3.fromHex("222222"),
		dark = Color3.fromHex("FFFFFF")
	}
}
```

A `Value` object stores which variant is in use right now.

```lua
Theme.current = scope:Value("light")
```

Finally, each colour is turned into a `Computed`, which dynamically pulls the
desired variant from the list.

```lua
Theme.dynamic = {}
for colour, variants in Theme.colours do
	Theme.dynamic[colour] = scope:Computed(function(use)
		return variants[use(Theme.current)]
	end)
end
```

This allows other code to easily access theme colours from `Theme.dynamic`.

```lua
Theme.current:set("light")
print(peek(Theme.dynamic.background)) --> 255, 255, 255

Theme.current:set("dark")
print(peek(Theme.dynamic.background)) --> 34, 34, 34
```
