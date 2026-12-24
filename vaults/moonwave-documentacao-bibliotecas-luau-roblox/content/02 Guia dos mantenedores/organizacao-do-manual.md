# Guiar o leitor do conceito ao membro da biblioteca

O catálogo da API responde quais membros existem; o guia deve mostrar por onde um criador de jogos começa. Para uma biblioteca de câmera, por exemplo, apresente primeiro o conceito de enquadramento, depois a operação no cliente e por último a referência dos métodos. A posição de cada capítulo e a organização das pastas tornam esse caminho explícito; datas de lançamento e notícias não precisam interromper o tutorial.

## Sobre esta edição

Recorte documental em inglês da revisão [`ff90433b8`](https://github.com/evaera/moonwave/blob/ff90433b85d992d00804cd00056f9b4cfe900e54/website/docs/Docs.md), de **evaera e colaboradores de Moonwave**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MPL-2.0](https://github.com/evaera/moonwave/blob/ff90433b85d992d00804cd00056f9b4cfe900e54/LICENSE.txt); o texto da licença acompanha o cofre em `LICENCA-MPL-2.0.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Texto selecionado da fonte

## Markdown Docs
Simply create a folder called `docs` in the root of your project and throw some Markdown files in there.

Your first markdown file should always be called `intro.md` - this is the file we will link to in the nav bar.

For an example of this, check out the default Docusaurus structure.

### Sidebar order

You can customize the order of your sidebar by adding front matter to your Markdown files.

### Nested sections

You can create nested doc sections by simply creating a subfolder inside `docs` and putting markdown files in it.

You can customize the name and position of the category by creating a `_category_.json` file and putting in it:

Optionally, you can also include the booleans `collapsible` to choose if the section may be collapsed and `collapsed` to choose if it should be by default.

## Blog

Just like before, create a new folder called `blog`. Now you can create Markdown files with the name: `YEAR-MM-DD-title-goes-here.md`.

For an example of this, check out the default Docusaurus structure.

Also check out Docusaurus's official blog documentation for more information on creating a blog.

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
