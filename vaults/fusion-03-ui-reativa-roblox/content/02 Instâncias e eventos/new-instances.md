# New Roblox instances

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Daniel P H Fox (Elttob). Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/docs/tutorials/roblox/new-instances.md).

[[00 Start Here/Home|Voltar ao índice]]

Fusion provides a `New` function when you're hydrating newly-made instances. It
creates a new instance, applies some default properties, then hydrates it with
a property table.

```lua
local message = scope:Value("Hello there!")

local ui = scope:New "TextLabel" {
	Name = "Greeting",
	Parent = PlayerGui.ScreenGui,

	Text = message
}

print(ui.Name) --> Greeting
print(ui.Text) --> Hello there!

message:set("Goodbye friend!")
task.wait() -- important: changes are applied on the next frame!
print(ui.Text) --> Goodbye friend!
```

-----

## Usage

The `New` function is called in two parts. First, call the function with the
type of instance, then pass in the property table:

```lua
local instance = scope:New("Part")({
	Parent = workspace,
	Color = Color3.new(1, 0, 0)
})
```

If you're using curly braces `{}` for your properties, and quotes `'' ""` for
your class type, the extra parentheses `()` are optional:

```lua
-- This only works when you're using curly braces {} and quotes '' ""!
local instance = scope:New "Part" {
	Parent = workspace,
	Color = Color3.new(1, 0, 0)
}
```

By design, `New` works just like `Hydrate` - it will apply properties the same
way. See the Hydrate tutorial to learn more. *(referência não incluída)*

-----

## Default Properties

When you create an instance using `Instance.new()`, Roblox will give it some
default properties. However, these tend to be outdated and aren't useful for
most people, leading to repetitive boilerplate needed to disable features that
nobody wants to use.

The `New` function will apply some of it's own default properties to fix this.
For example, by default borders on UI are disabled, automatic colouring is
turned off and default content is removed.


Showing the difference between a text label made with Instance.new and Fusion's New function. *(ilustração disponível na origem)*

For a complete list, [take a look at Fusion's default properties file.](https://github.com/Elttob/Fusion/blob/main/src/Instances/defaultProps.luau)
