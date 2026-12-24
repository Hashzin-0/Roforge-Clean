# Story Props

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** flipbook-labs e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/docs/obsidian-vault/api/story-props.md).
- **Escopo:** capítulo do cofre Obsidian público do Flipbook. Instalação, engenharia interna, capturas ou telemetria não fazem parte da seleção.

[[00 Start Here/Home|Voltar ao índice]]

When a Story's `story` property is a function, Flipbook calls it with a single `StoryProps` table containing the following.

| **Property** | **Type**            | **Description**                                                                                                                                                                          |
| ------------ | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `container`  | `Instance`          | Where the Story renders. Parent your UI here when you don't return it from the function.                                                                                                 |
| `controls`   | `{ [string]: any }` | The current value of each of the Story's [[03 Revisão visual e qualidade/controls|Controls]], keyed by control name. Changing a control re-renders the Story with the new values.                           |
| `colorMode`  | `"Dark" \| "Light"` | The color mode Flipbook is rendering with: Studio's theme, unless overridden in [[03 Revisão visual e qualidade/the-flipbook-interface|Settings]]. Use it to match your UI's colors to the canvas. |
| `themeName`  | `string`            | The app theme Flipbook is rendering with, such as `"Default"` or `"Kids"`. Matches Foundation's `ThemeName` enum. Set it in [[03 Revisão visual e qualidade/the-flipbook-interface|Settings]].     |
| `theme`      | `"Dark" \| "Light"` | **Deprecated.** Use `colorMode` instead.                                                                                                                                                 |
| `locale`     | `string`            | Currently always `"en-us"`.                                                                                                                                                              |
| `plugin`     | `Pluginlike`        | A wrapper around Flipbook's plugin instance. Its methods do nothing when Flipbook is embedded in an experience *(referência não incluída)*.                                        |
| `widget`     | `GuiBase2d`         | The GUI hosting Flipbook's interface. Useful for mounting overlays, like popups and tooltips, that need to escape the Story's container.                                                 |

This Story parents its UI to `props.container` instead of returning it, and returns a cleanup function that runs when the Story unmounts:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

And this one reads `props.controls` to configure what it renders:

> O exemplo textual está referenciado no capítulo original; o arquivo de código não acompanha o cofre.

> [!seealso]
> [[02 Contratos de componentes/story-format|Story Format]]: the full Story module API
> [[03 Revisão visual e qualidade/controls|Controls]] · [[01 Stories e composição/writing-stories|Writing Stories]]
