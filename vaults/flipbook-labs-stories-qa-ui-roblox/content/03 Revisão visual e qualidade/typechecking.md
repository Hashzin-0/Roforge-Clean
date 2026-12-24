# Typechecking

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** flipbook-labs e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/docs/obsidian-vault/usage/typechecking.md).
- **Escopo:** capítulo do cofre Obsidian público do Flipbook. Instalação, engenharia interna, capturas ou telemetria não fazem parte da seleção.

[[00 Start Here/Home|Voltar ao índice]]

Stories and Storybooks are plain ModuleScripts, so by default a mistake in their shape (a missing `story` function or a misspelled field) only surfaces when Flipbook loads them. Storyteller *(referência não incluída)*, the library behind Flipbook, exports types you can annotate with to catch those mistakes as you write instead.

Add Storyteller to your project (via Wally, or the released model from the [Storyteller repo](https://github.com/flipbook-labs/storyteller)), then annotate your modules.

Annotate a Storybook with `Storyteller.Storybook`:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

And a Story with `Storyteller.Story<T>`, where `T` is the type your `story` function returns:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

With these annotations in place, Luau analysis (for example luau-lsp in your editor) flags a malformed Storybook or Story before you ever open it in Flipbook: a missing `story`, a mistyped `storyRoots`, or a control whose shape doesn't match.

<!-- capture {
  "asset": "assets/typechecking-editor-error.png",
  "kind": "external",
  "setup": ["in an editor with luau-lsp, annotate a story with Storyteller.Story<Instance> and misspell the story property", "screenshot the reported type error"],
  "frame": "plugin-window",
  "theme": "dark",
  "alt": "An editor showing a type error on a malformed Story"
} -->

Storyteller also exports `Storyteller.StoryProps` for the object passed to your story function, and the control types (`Storyteller.StoryControlsSchema` and the individual `*Control` types) for annotating [[03 Revisão visual e qualidade/controls|controls]].

> [!seealso]
> Storyteller *(referência não incluída)* · [[02 Contratos de componentes/story-format|Story Format]] · [[02 Contratos de componentes/storybook-format|Storybook Format]]
