# Story: isolating a UI component

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** flipbook-labs e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/docs/obsidian-vault/concepts/story.md).
- **Escopo:** capítulo do cofre Obsidian público do Flipbook. Instalação, engenharia interna, capturas ou telemetria não fazem parte da seleção.

[[00 Start Here/Home|Voltar ao índice]]

A Story renders a piece of UI on its own, in a sandboxed canvas. It's lifted out of your game so you can build and review it without running the whole experience to reach the screen it lives on.

Concretely, a Story is a [ModuleScript](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) with a `.story` extension that returns a table with a `story` function. Flipbook calls that function to mount the UI into the canvas, then tears it down when you navigate away:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

This Story uses Flipbook's built-in function-based renderer: it builds a `TextButton` and returns it. Because you hand back the Instance, Flipbook owns its lifecycle and cleans it up so you don't leak instances while iterating.

When you need to manage the UI lifecycle yourself (for example, to parent instances to a specific location or to clean up connections on unmount), the `story` function can instead parent the UI to `props.container` and return a cleanup callback:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

The legacy Hoarcekat *(referência não incluída)* shape, where the whole module is a `function(container)` that returns its own cleanup, is supported too. To render with a UI library instead, the same `story` function can return a React, Fusion, or Roact element; see [[01 Stories e composição/writing-stories|Writing Stories]] for wiring one up.

## The Canvas

<!-- capture {
  "asset": "assets/concepts-story-canvas.png",
  "kind": "story",
  "story": "workspace/code-samples/src/Default/Button.story.luau",
  "setup": ["open the Button story so the canvas shows it isolated with its name and summary above"],
  "frame": "canvas",
  "theme": "dark",
  "alt": "A story rendered alone in the sandboxed canvas"
} -->

Each Story renders into its own sandboxed canvas, isolated from the rest of your game. In a running experience a given piece of UI might only surface after a particular sequence of states (a panel that appears once its data has loaded, say), and reproducing that by hand on every edit is slow. The canvas lets you render that state directly and interact with it in place.

The canvas is closer to a Figma and Storybook hybrid than to a single fixed component. Today it renders a single Story, but it's built to grow toward multi-story views and documentation living alongside the live preview.

When you open a Story, Flipbook:

1. Loads the module fresh through ModuleLoader *(referência não incluída)*, bypassing Roblox's `require` cache so that editing the Story hot-reloads its preview without restarting the plugin.
2. Calls the `story` function with a [[02 Contratos de componentes/story-props|StoryProps]] object: the render container, the current [[03 Revisão visual e qualidade/controls|controls]], the Studio theme, and more.
3. Renders whatever the function returns into the canvas, and tears it down when you navigate away.

That fresh-load step is the reason saving a Story updates its preview instantly.

## Stories Without a Storybook

A Story needs a [[01 Stories e composição/storybook|Storybook]] to render. The Storybook's `storyRoots` tell Flipbook where to look for Stories. A Story that no Storybook covers still appears in the tree, under an "Unknown Stories" folder, but Flipbook won't preview it until a Storybook covers it.

The harder hurdle is getting the module _shape_ right. Storyteller validates the returned table when it loads a Story and raises a "Story is malformed" error if it doesn't match, but there's no static typechecking to catch a missing `story` function or a misplaced field as you write, so a mistake tends to surface only when you open the Story. [[03 Revisão visual e qualidade/typechecking|Typechecking]] with Storyteller's types is how you get ahead of it.

> [!seealso]
> [[02 Contratos de componentes/story-format|Story Format]]: the full module API
> [[01 Stories e composição/storybook|Storybook]] · [[01 Stories e composição/writing-stories|Writing Stories]]
