# Writing Tests

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Roblox e colaboradores de TestEZ. Licença do texto selecionado: Apache-2.0, conforme [aviso original](https://github.com/Roblox/testez/blob/26a5247631279154c74425b94583c189b8447d0f/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/Roblox/testez/blob/26a5247631279154c74425b94583c189b8447d0f/docs/getting-started/writing-tests.md).
- **Escopo:** versão fixada de TestEZ. Alteração editorial do Roforge: trechos externos e de execução foram omitidos; a nota mostra a organização da suíte, não resultados de testes de um jogo.

[[00 Start Here/Home|Voltar ao índice]]

Create `.spec.lua` files (or Roblox objects with the `.spec` suffix) for each module you want to test. These modules should return a function that in turn calls functions from TestEZ.

A simple module and associated TestEZ spec might look like:

`Greeter.lua`
```lua
local Greeter = {}

function Greeter:greet(person)
	return "Hello, " .. person
end

return Greeter
```

`Greeter.spec.lua`
```lua
return function()
	local Greeter = require(script.Parent.Greeter)

	describe("greet", function()
		it("should include the customary English greeting", function()
			local greeting = Greeter:greet("X")
			expect(greeting:match("Hello")).to.be.ok()
		end)

		it("should include the person being greeted", function()
			local greeting = Greeter:greet("Joe")
			expect(greeting:match("Joe")).to.be.ok()
		end)
	end)
end
```

The functions `describe`, `it`, and `expect` are injected by TestEZ and automatically hook into the current testing context.

Every module is implicitly scoped according to its path, meaning the tree that the above test represents might be:

```text
LuaChat
	Greeter
		greet
			[+] should include the customary English greeting
			[+] should include the person being greeted
```
