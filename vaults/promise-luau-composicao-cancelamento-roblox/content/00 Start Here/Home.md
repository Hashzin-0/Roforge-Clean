# Promise: composição e cancelamento de tarefas no Roblox

Cofre da documentação mantida por evaera sobre o modelo Promise em Luau: resolução/rejeição, encadeamento, cancelamento e limites em tarefas de jogo e animações. Conteúdo de referência em inglês. Nenhum módulo é instalado; exemplos são apenas texto e não foram executados.

Documentação autoral atribuída a **Eryn L. K. (evaera) e colaboradores**, sob [MIT](https://github.com/evaera/roblox-lua-promise/blob/031d429c82ee458a849e79fa523523bd349d7695/LICENSE). 3 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Para uma animação de abertura que também pode ser fechada pelo jogador, anote quem é o consumidor, o que marca a conclusão e o que remove conexões ou interrompe o tween. Compare isso nos casos de rejeição e cancelamento: são fluxos diferentes. A recomendação histórica sobre spawn, wait e delay se refere às funções legadas; não compare diretamente seus tempos com o agendador task moderno do Studio.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Composição e propagação

- [[01 Composição e propagação/whyusepromises|Why use Promises?]]
- [[01 Composição e propagação/tour|Tour of Promises]]

## 02 Casos de jogo e animação

- [[02 Casos de jogo e animação/examples|Examples]]

## Trilhas de consulta prática

- **Tornar cancelável uma animação da UI:** [[01 Composição e propagação/whyusepromises|Why use Promises?]] → [[01 Composição e propagação/tour|Tour of Promises]] → [[02 Casos de jogo e animação/examples|Examples]]

[Documentação oficial da versão](https://eryn.io/roblox-lua-promise/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
