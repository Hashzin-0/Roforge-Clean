# The Flipbook Interface

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** flipbook-labs e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/docs/obsidian-vault/usage/the-flipbook-interface.md).
- **Escopo:** capítulo do cofre Obsidian público do Flipbook. Instalação, engenharia interna, capturas ou telemetria não fazem parte da seleção.

[[00 Start Here/Home|Voltar ao índice]]

Flipbook opens as a single panel split into three areas: the sidebar on the left, the canvas in the middle, and the topbar across the top. A [[03 Revisão visual e qualidade/controls|Controls]] panel appears below the canvas when the open Story defines controls. This page walks through each area and what you can do from it.

<!-- capture {
  "asset": "assets/interface-overview.png",
  "kind": "plugin",
  "story": "workspace/code-samples/src/React/ReactButtonControls.story.luau",
  "setup": ["open the ReactButtonControls story so the canvas and controls panel are populated"],
  "frame": "plugin-window",
  "theme": "dark",
  "alt": "The Flipbook plugin window showing the sidebar, canvas, topbar, and controls panel"
} -->

## The Sidebar

The sidebar lists every [[01 Stories e composição/storybook|Storybook]] Flipbook found and the [[01 Stories e composição/story|Stories]] underneath each one. Selecting a Story renders it in the canvas.

A search box sits at the top. Type into it to filter the tree to matching Stories and Storybooks. Separate terms with `|` to show matches for any term, such as `Button|Dialog`. A Story that no Storybook covers still appears, grouped under an "Unknown Stories" folder, and won't preview until a Storybook covers it (see [[01 Stories e composição/storybook|Storybook]]).

Drag the sidebar's right edge to resize it. The width is remembered between sessions, and you can set a default in [[03 Revisão visual e qualidade/the-flipbook-interface|Settings]].

<!-- capture {
  "asset": "assets/interface-sidebar-search.png",
  "kind": "plugin",
  "story": "workspace/code-samples/src/React/ReactButtonControls.story.luau",
  "setup": ["type a term into the sidebar search box so the tree filters"],
  "frame": "plugin-window",
  "theme": "dark",
  "alt": "The sidebar with the search box filtering the Story tree"
} -->

## The Canvas

The canvas renders the selected Story on its own, isolated from the rest of your game. Editing the Story reloads the preview, so you can shape a component and see the result without reopening it.

The zoom controls in the topbar scale the canvas up and down, which helps when you are working on something small or want to see a large surface in full.

## The Topbar

The topbar holds the actions for the open Story on the left and Flipbook's support actions on the right.

The Story actions are:

- **Zoom In** and **Zoom Out**: scale the canvas.
- **View Source Code**: open the Story's module in the Script Editor.
- **Preview in Viewport**: render the Story into the 3D viewport instead of the plugin canvas. This action is available when Flipbook runs as a Studio plugin, not when it is embedded in an experience *(referência não incluída)*.
- **View in Explorer**: select the Story's container in the Studio Explorer.
- **Theme**: choose System, Dark, or Light. System matches Studio's theme.

The support actions are:

- **Embed into Experience**: add the Flipbook runtime to the current place so you can open your Storybooks while playing. See Embedding Flipbook *(referência não incluída)*.
- **Help**: open the About dialog, send feedback, or view the Logs.
- **Settings**: open the Settings screen.
