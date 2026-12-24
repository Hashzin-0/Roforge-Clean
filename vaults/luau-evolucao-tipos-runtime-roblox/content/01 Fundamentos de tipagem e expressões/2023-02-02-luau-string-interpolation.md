# String Interpolation

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Equipe Luau (Roblox Corporation; créditos por nota). Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/luau-lang/site/blob/a7e2295add83030279627dfbc8ed7c1c2bbd1bd6/LICENSE.md).
- **Versão original e nota:** [fonte fixada](https://github.com/luau-lang/site/blob/a7e2295add83030279627dfbc8ed7c1c2bbd1bd6/src/content/news/2023-02-02-luau-string-interpolation.md).
- **Data publicada na fonte:** 2023-02-02.
- **Artigo oficial:** [luau.org/news](https://luau.org/news/2023-02-02-luau-string-interpolation/).

[[00 Start Here/Home|Voltar ao índice]]

String interpolation is the new syntax introduced to Luau that allows you to create a string literal with expressions inside of that string literal.

In short, it's a safer and more ergonomic alternative over `string.format`.

Here's a quick example of a string interpolation:

```luau
local combos = {2, 7, 1, 8, 5}
print(`The lock combination is {table.concat(combos)}. Again, {table.concat(combos, ", ")}.`)
--> The lock combination is 27185. Again, 2, 7, 1, 8, 5.
```

String interpolation also composes well with the `__tostring` metamethod.

```luau
local balance = setmetatable({ value = 500 }, {
    __tostring = function(self)
        return "$" .. tostring(self.value)
    end
})

print(`You have {balance}!`)
--> You have $500!
```

To find out more details about this feature, check out Luau Syntax page *(referência não incluída)*.

This is also the first major language feature implemented in a [contribution](https://github.com/Roblox/luau/pull/614) from the open-source community. Thanks [Kampfkarren](https://github.com/Kampfkarren)!
