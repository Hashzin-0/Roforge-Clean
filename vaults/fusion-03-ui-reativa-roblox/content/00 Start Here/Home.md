# Fusion 0.3: interfaces reativas no Roblox

Trilha oficial de Fusion 0.3 para Roblox Studio: escopos, valores computados, componentes nativos, animação e testes de comportamento. É a documentação da versão 0.3, não o pacote Fusion nem um passo automático de instalação.

Documentação autoral atribuída a **Daniel P H Fox (Elttob)**, sob [MIT](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/LICENSE). 19 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Comece com escopos e estado. Passe ao vínculo com instâncias Roblox; depois escolha Tween ou Spring pelo comportamento desejado. Compare os exemplos com a versão 0.3 instalada no seu projeto. Trechos Luau de documentação foram preservados como texto para leitura, sem arquivos executáveis.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Estado e escopos

- [[01 Estado e escopos/scopes|Scopes and cleanup]]
- [[01 Estado e escopos/values|Values]]
- [[01 Estado e escopos/computeds|Computed values]]
- [[01 Estado e escopos/observers|Observers]]

## 02 Instâncias e eventos

- [[02 Instâncias e eventos/new-instances|New Roblox instances]]
- [[02 Instâncias e eventos/events|Roblox events]]
- [[02 Instâncias e eventos/outputs|Instance property outputs]]
- [[02 Instâncias e eventos/parenting|Parenting and children]]

## 03 Motion de interface

- [[03 Motion de interface/tweens|Tweens]]
- [[03 Motion de interface/springs|Springs]]

## 04 Componentes robustos

- [[04 Componentes robustos/components|Reusable components]]
- [[04 Componentes robustos/error-safety|Error safety]]
- [[04 Componentes robustos/optimisation|Optimisation]]
- [[04 Componentes robustos/state|State design]]
- [[04 Componentes robustos/forpairs|ForPairs reactive iteration]]

## 05 Exemplos de UI

- [[05 Exemplos de UI/button-component|Button component example]]
- [[05 Exemplos de UI/light-and-dark-theme|Light and dark theme example]]
- [[05 Exemplos de UI/loading-spinner|Loading spinner example]]
- [[05 Exemplos de UI/player-list|Reactive player list example]]

## Trilhas de consulta prática

- **Estado e ciclo de vida:** [[01 Estado e escopos/scopes|Scopes and cleanup]] → [[01 Estado e escopos/computeds|Computed values]] → [[04 Componentes robustos/state|State design]]
- **Botão com microinterações:** [[02 Instâncias e eventos/events|Roblox events]] → [[03 Motion de interface/springs|Springs]] → [[05 Exemplos de UI/button-component|Button component example]]
- **Tema e composição:** [[02 Instâncias e eventos/parenting|Parenting and children]] → [[04 Componentes robustos/components|Reusable components]] → [[05 Exemplos de UI/light-and-dark-theme|Light and dark theme example]]

[Documentação oficial da versão](https://elttob.uk/Fusion/0.3/tutorials/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
