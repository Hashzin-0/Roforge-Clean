# Associar membros à API e ao contexto correto

Na documentação de uma biblioteca Roblox, nomear um método não diz se ele pertence a uma classe nem onde pode ser usado. Vincule o membro à classe, diferencie o que é público do que é detalhe interno e indique se a chamada é de cliente, servidor ou plugin do Studio. Uma operação que pode aguardar merece essa indicação junto dos parâmetros e do retorno, não apenas numa página genérica.

## Sobre esta edição

Recorte documental em inglês da revisão [`ff90433b8`](https://github.com/evaera/moonwave/blob/ff90433b85d992d00804cd00056f9b4cfe900e54/website/docs/TagList.md), de **evaera e colaboradores de Moonwave**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MPL-2.0](https://github.com/evaera/moonwave/blob/ff90433b85d992d00804cd00056f9b4cfe900e54/LICENSE.txt); o texto da licença acompanha o cofre em `LICENCA-MPL-2.0.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Texto selecionado da fonte

This page lists all of the doc tags that Moonwave supports. Tags can take various arguments or be exclusive with or require other tags, so make sure you check the description of each one to understand what it does and how to use it.

Some tags take arguments. These arguments are described with the following pattern:

- `<angled brackets>` denote **required** arguments.
- `[square brackets]` denote **optional** arguments.

You should **not include these** brackets when using these tags in your code.

Make sure you check out the Writing Types guide for more information on how to write types.

## Doc Comments

Doc comments in Moonwave are denoted in one of two ways: A multi-line comment with a single equals sign between the square brackets, or a set of single-line triple-dash comments. Either one is acceptable, and these docs will interchangeably use both styles.

Any line that doesn't begin with `@` or `.` within your doc comment is part of the description. You can use Markdown in the description, including code blocks and admonitions (this text is in an admonition right now!).

- You can use the `[ClassName]` short link syntax to link to classes from within doc comments.
- You can use `[ClassName:method]` or `[ClassName.member]` to link directly to a member of another class
- You can also link to Roblox classes, like `[CFrame]` or `[Part]`.

Doc Comments are always one of four types: class, function, property, or type. Each of these has its own respective tag that turns the doc comment they appear in to that type of doc comment. You should only have one of these per doc comment.

### @class

`@class <name>`

Denote a class. Generally, it's a good idea to have one per `.lua` file.

Conventionally this tag should appear right before the class it's documenting is defined, but it can appear anywhere:

### @within

`@within <class name>`

Doc comments other than `@class` require a `@within` tag describing what class they belong to. Having type, property, or function without belonging to a class is an error.

### @prop

`@prop <name> <type>`

Denotes a property with a required type of the property. These can appear anywhere in the file, but should usually go near the class they belong to.

### @type

`@type <name> <type>`

Denotes a type. This is an abstract concept: types that are associated with classes are really just a way to assign a name to a commonly used type. Imagine if you had a library that referred to tables with `x`, `y`, and `z` fields often. It's easier to write that type once and then refer to it later.

You can then use this type in other positions, like a property or to a parameter of a function.

### @interface

`@interface <name>`

The `@interface` tag refers to the type of a table. It can be used to document the fields of a table that's commonly used in your project.

Fields of the interface are written in the description with lines beginning with a period (`.`), immediately followed by the field name. If preferred, the `@field` tag may also be used.

### @function

`@function <name>`

`@method <name>`

The `@function` tag should only be used to document functions that do not actually appear in your file or are automatically generated.

Alternatively, the `@method` tag may be used to indicate a method (invoked with `:` instead of `.`).

**As of Moonwave v0.3.0**...

- Free functions no longer require the use of `@function` - only `@within`.
- Parameters and return types are automatically detected in functions, so documenting them manually is not required if
they already have Luau types.

By default, when you place a doc comment above a function, Moonwave will automatically detect that it is a function doc comment so using `@function` is not required.

Or using the `@method` tag (note that the function definition is missing):

## The Tag Tag
Yes, you read that right: there's a `@tag` tag.

### @tag

`@tag <tag name>`

The `@tag` tag lets you add *"tags"* to your class members that are displayed visually alongside the item name.

For example, imagine you had a class that abstracted over Players and NPCs in your game. You might have functions that only work for players and functions that only work for NPCs. In that case, the `@tag` tag is useful for communicating that quickly to your readers.

## Function tags

This section describes tags that may only be used in function doc comments.

### @yields

`@yields`

Indicates that this is a yielding function.

### @param

`@param <name> [type] -- [description]`

Describes a parameter for a function. This tag can appear multiple times in a doc comment, and each parameter should have its own.

Parameter names and types are automatically detected when using Luau type annotations, so using the `@param` tag is only required if you want to specify a description.

The `@param` `type` argument is optional if the parameter type is specified inline with Luau type annotations. You can still specify it to override.

As of Moonwave v0.3.0, having an undocumented parameter, or an extra `@param` tag with no corresponding Lua parameter, is an error.

The `@param` tag begins with the parameter name, followed by a space and the type. Optionally, this can be followed by two dashes (`--`) and a description. Markdown is parsed in the description.

### @return

`@return <type> -- [description]`

Describes a return value for a function. This tag can appear multiple times in a doc comment, and each return value should have its own.

Return types are automatically detected when using Luau type annotations, so using the `@return` tag is only
required if you want to specify a description.

If you choose to use the `@return` tag, you must specify all returns with `@return` doc tags. Any return types that were automatically detected are discarded if *any* `@return` tag is manually specified.

The `@return` tag is followed by the type of the return. Optionally, this can be followed by two dashes (`--`) and a description. Markdown is parsed in the description.

### @error

`@error <type> -- [description]`

Describes a potential error that this function could raise. This tag can appear multiple times in a doc comment, and each error type should have its own.

The `@error` tag is followed by the type of the error. Optionally, this can be followed by two dashes (`--`) and a description. Markdown is parsed in the description.

## Usage tags

These tags can appear on any type of doc comment.

### @unreleased

`@unreleased`

Indicates that this item is unreleased and may only be usable in pre-release versions.

### @since

`@since <version>`

Documents what version of your library this function was added.

### @deprecated

`@deprecated <version> -- [description]`

Marks this item as deprecated. Requires the version the item was deprecated, optionally followed by two dashes and a description of what to use instead. Markdown is parsed in the description.

## Realm tags

These tags indicate that an item is only available for use on the server, client, or within a plugin.

More than one of these can be specified at a time, so you can have a function that is only usable on the server or within a plugin, but not on the client, for example.

### @server

`@server`

Indicates that this item may only be used on the server.

### @client

`@client`

Indicates that this item may only be used on the client.

### @plugin

`@plugin`

Indicates that this item may only be used from within a plugin.

## Visibility tags

### @private

`@private`

Indicates that this item is private and should only be used by the library author or within the same class.

By default, items marked with `@private` are not shown, and must be enabled by checking the "Show private" box that appears at the top of the page.

### @ignore

`@ignore`

Indicates that this item's documentation should not appear on the generated website. You might want to still document an item so that other tools such as a language server or autocomplete have access to the information without making it publicly visible.

## Property tags

These tags can only appear on `@prop` doc comments.

### @readonly

`@readonly`

Indicates that this property is read-only and should not be modified by the user.

## Class tags

These tags can only appear on `@class` doc comments.

### @__index

`@__index <name>`

By default, Moonwave will detect functions denoted in both of these styles:

Sometimes though, your `__index` table is not actually named `__index`. In that case, you can specify what it is called and Moonwave will detect the functions properly.

## External Type Tag

### @external

`@external <name> <url>`

The `@external` tag lets you link external tags outside of your Moonwave project in your project.

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
