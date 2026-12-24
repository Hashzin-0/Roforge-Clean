# Flipbook: cofre de componentes e testes visuais no Roblox

Cofre Obsidian autoral do Flipbook para revisar componentes de UI do Roblox em estados isolados. O recorte inclui stories, controles de QA, contratos das propriedades, typecheck e diagnóstico. Não traz o plugin, dados de telemetria, instalações, rascunhos ou engenharia interna.

Documentação autoral atribuída a **flipbook-labs e colaboradores**, sob [MIT](https://github.com/flipbook-labs/flipbook/blob/c691cd1543c75c3f8ed4af01ab9dd9c90df431be/LICENSE). 10 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Modele primeiro um componente isolado. Defina estados como vazio, indisponível, carregando e texto longo; teste as variantes sem precisar percorrer todo o jogo. Use os controles e typecheck para revisar o contrato antes de integrar a tela.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Stories e composição

- [[01 Stories e composição/story|Story: isolating a UI component]]
- [[01 Stories e composição/storybook|Storybook: grouping UI stories]]
- [[01 Stories e composição/writing-stories|Writing and organizing stories]]

## 02 Contratos de componentes

- [[02 Contratos de componentes/story-format|Story Format]]
- [[02 Contratos de componentes/story-props|Story Props]]
- [[02 Contratos de componentes/storybook-format|Storybook Format]]

## 03 Revisão visual e qualidade

- [[03 Revisão visual e qualidade/controls|Controls]]
- [[03 Revisão visual e qualidade/the-flipbook-interface|The Flipbook Interface]]
- [[03 Revisão visual e qualidade/troubleshooting|Troubleshooting]]
- [[03 Revisão visual e qualidade/typechecking|Typechecking]]

## Trilhas de consulta prática

- **Do painel isolado aos estados de teste:** [[01 Stories e composição/story|Story: isolating a UI component]] → [[02 Contratos de componentes/story-props|Story Props]] → [[03 Revisão visual e qualidade/controls|Controls]]
- **Organização e comportamento previsível:** [[01 Stories e composição/storybook|Storybook: grouping UI stories]] → [[01 Stories e composição/writing-stories|Writing and organizing stories]] → [[03 Revisão visual e qualidade/typechecking|Typechecking]]

[Documentação oficial da versão](https://flipbook-labs.github.io/flipbook/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
