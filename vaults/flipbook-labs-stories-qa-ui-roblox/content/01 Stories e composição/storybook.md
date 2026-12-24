# Storybook: grouping UI stories

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** flipbook-labs e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/docs/obsidian-vault/concepts/storybook.md).
- **Escopo:** capítulo do cofre Obsidian público do Flipbook. Instalação, engenharia interna, capturas ou telemetria não fazem parte da seleção.

[[00 Start Here/Home|Voltar ao índice]]

A Storybook is the map that tells Flipbook where your [[01 Stories e composição/story|Stories]] live. It's a [ModuleScript](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) with a `.storybook` extension that returns a table with a `storyRoots` array naming the locations whose descendants Flipbook searches for `.story` modules:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

Point `storyRoots` at any instances you like, and Flipbook walks their descendants, listing every `.story` module it finds underneath that Storybook in the tree. A Storybook with no `storyRoots` array isn't shown in the Flipbook UI, since there's nothing for it to surface.

## What a Storybook Configures

Beyond discovery, a Storybook holds the configuration its Stories share, so you set it once rather than repeating it in every Story:

- `packages`: the UI library used to render Stories (React, Fusion, or Roact). Defining it here means every Story under the Storybook renders with it, and an individual Story can still override `packages` when it needs a different renderer. See [[01 Stories e composição/writing-stories|Writing Stories]].
- `name`: what the Storybook is called in the tree. Defaults to the module name with the extension stripped, so `Sample.storybook` becomes `Sample`.

See [[02 Contratos de componentes/storybook-format|Storybook Format]] for the full list of properties.

## Storybooks and Stories

The split is deliberate: a Story describes one piece of UI, while the Storybook says where Stories are and how to render them. Keeping discovery and configuration in one place is what lets a Story stay focused on the component it renders.

A Story that no Storybook covers still appears, under an "Unknown Stories" folder, but Flipbook won't preview it. See [[01 Stories e composição/story|Stories Without a Storybook]] for what that means in practice.

> [!seealso]
> [[02 Contratos de componentes/storybook-format|Storybook Format]]: the full module API
> [[01 Stories e composição/story|Story]] · [[01 Stories e composição/writing-stories|Writing Stories]]
