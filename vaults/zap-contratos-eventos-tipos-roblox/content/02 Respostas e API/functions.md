# Functions

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** The Redblox Authors e colaboradores de Zap. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/red-blox/zap/blob/8cd17ab78192217600eec6f688ed8f8aab18d707/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/red-blox/zap/blob/8cd17ab78192217600eec6f688ed8f8aab18d707/docs/config/functions.md).
- **Escopo:** documentação da biblioteca na revisão fixada; trechos de instalação e componentes dinâmicos do site não acompanham a nota. Não é garantia universal de desempenho ou disponibilidade de versões posteriores.

[[00 Start Here/Home|Voltar ao índice]]

Functions are another method of communication where the client can send arguments and have them returned by the server. For security, Zap only supports Client -> Server -> Client functions, not Server -> Client -> Server.

## Defining Functions

Functions are defined in your config file using the `funct` keyword.


```text
funct Test = {
    call: Async,
    args: (Foo: u8, Bar: string.utf8),
    rets: enum { Success, Fail }
}
```


As you can see they have three fields. Let's go over them one by one:

### `call`

This field determines how the function is listened to on the server. The function will take the `args` as parameters and return `rets`.

- `Async` functions can be listened to by one function, and they are called asynchronously.
- `Sync` functions can be listened to by one function, and they are called synchronously.

::: danger
Synchronous functions are not recommended, and should only be used when performance is critical.

- If a synchronous function callback yields it will cause **undefined and game-breaking behavior**.
- If a synchronous function callback errors it will cause **the packet to be dropped**.

Use synchronous functions with extreme caution.


### `args`

This field determines the data that is sent to the server. It can be any [[01 Tipos e contratos/types|Zap type]].

- If the client doesn't send any data, the `args` field should be excluded.
- Parameter names and parentheses are optional to preserve backwards compatibility. If parantheses are excluded, the function can only have one unnamed parameter.


```text
funct OneUnnamedParameter = {
    call: Async,
    args: u8,
    rets: enum { Success, Fail }
}

funct TwoUnnamedParameters = {
    call: Async,
    args: (u8, string.utf8),
    rets: enum { Success, Fail }
}
```


### `rets`

This field determines the data that is sent back to the client from the server. It can be any [[01 Tipos e contratos/types|Zap type]].

- If the server doesn't return any data, the `rets` field should be excluded.
- Unlike `args`, `rets` cannot be named.
- The function can return multiple values by separating each type with a comma and wrapping them all in parentheses:


```text
funct MultipleRets = {
    call: Async,
    args: boolean,
    rets: (enum { Success, Fail }, string.utf8)
}
```
