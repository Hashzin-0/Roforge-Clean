# Debugging Tests

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Roblox e colaboradores de TestEZ. Licença do texto selecionado: Apache-2.0, conforme [aviso original](https://github.com/Roblox/testez/blob/26a5247631279154c74425b94583c189b8447d0f/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/Roblox/testez/blob/26a5247631279154c74425b94583c189b8447d0f/docs/getting-started/debugging-tests.md).
- **Escopo:** versão fixada de TestEZ. Alteração editorial do Roforge: trechos externos e de execução foram omitidos; a nota mostra a organização da suíte, não resultados de testes de um jogo.

[[00 Start Here/Home|Voltar ao índice]]

Often during development, you'll want to only run the test that's concerned with the specific code you're working on.

TestEZ provides the `SKIP()` and `FOCUS()` functions to either skip or focus the block that the call is contained in.

This mechanism does not work for `it` blocks; use `itSKIP` and `itFOCUS` instead. Code inside `it` blocks is not run until tests are executed, while `describe` blocks are run immediately to figure out what tests a project contains.

For example, you might want to run the tests targeting a specific method or two for a `DateTime` module:

`DateTime.spec.lua`
```lua
return function()
	describe("new", function()
		FOCUS()

		it("does really important things", function()
			-- This block will run!
		end)
	end)

	itFOCUS("has all methods we expect", function()
		-- Calling FOCUS() would be too late here, so we use itFOCUS instead.

		-- This block will run, too
	end)

	describe("Format()", function()
		it("formats things", function()
			-- This block will never run!
		end)
	end)
end
```
**Warning**
	`FOCUS` and `SKIP` are intended exclusively for development. It's not recommended that tests containing these calls are checked into version control.

	Future versions of TestEZ will be able to detect this when running in a CI system and fail tests to prevent that from happening.
