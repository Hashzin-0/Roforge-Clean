# Writing and organizing stories

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** flipbook-labs e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/docs/obsidian-vault/usage/writing-stories.md).
- **Escopo:** capítulo do cofre Obsidian público do Flipbook. Instalação, engenharia interna, capturas ou telemetria não fazem parte da seleção.

[[00 Start Here/Home|Voltar ao índice]]

Once you've rendered your first Story *(referência não incluída)*, this guide covers the two file types in more detail and how to write Stories for your UI framework.

## Storybooks and Stories

A [[01 Stories e composição/storybook|Storybook]] is any ModuleScript with a `.storybook` extension. It acts as the topmost configuration for each collection of Stories in your project and defines a `storyRoots` array that tells Flipbook where to search for Stories.

A [[01 Stories e composição/story|Story]] is any ModuleScript with a `.story` extension, typically parented as a sibling to the UI component it renders. Stories are what you will be working with the most. The Storybook is what tells Flipbook how to find and render them.

See [[02 Contratos de componentes/storybook-format|Storybook Format]] and [[02 Contratos de componentes/story-format|Story Format]] for the full module APIs, including [[02 Contratos de componentes/story-format|what a story function can return]] with the default renderer: an Instance, or a cleanup function for when you manage the UI's lifecycle yourself.

## Using Frameworks

By default, Flipbook uses a function-based renderer with support for Roblox Instances to get you up and running. Simply returning an Instance allows Flipbook to manage the creation and destruction of that Instance so you don't leak memory while working.

Flipbook also has built-in support for UI libraries like React *(referência não incluída)* and Fusion *(referência não incluída)*. The full list can be seen in Frameworks *(referência não incluída)*.

You can tell Flipbook to use a particular UI library by passing in the `packages` object. Here's an example with React:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

It can be tedious to supply the `packages` object in each Story module, which is why it is more common to add them globally in the Storybook so that all Stories can render with the UI library you use across your project.

The following example splits out the body of the story to a ReactButton component and offloads the definition of `packages` to the Storybook:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

<!-- capture {
  "asset": "assets/writing-stories-first-render.png",
  "kind": "story",
  "story": "workspace/code-samples/src/React/ReactButton.story.luau",
  "setup": ["open the ReactButton story"],
  "frame": "canvas",
  "theme": "dark",
  "alt": "The ReactButton story rendered in the canvas"
} -->

> [!tip]
> Stories can individually override the global `packages` so if you need to use another UI library for a particular Story, you can do that.
