# Iris: painéis de visualização de estado no Roblox

Cofre da documentação comunitária da biblioteca Iris: ciclo do painel em modo imediato, identidade e vida dos widgets, configuração local, eventos e diagnóstico. Útil no Studio para inspecionar o estado de um jogo sem confundir o painel de desenvolvimento com a UI final do jogador.

Documentação autoral atribuída a **Michael_48, SirMallard e colaboradores de Iris**, sob [MIT](https://github.com/SirMallard/Iris/blob/1043909bccf0c532811d60f915a1ce1ec28db867/LICENSE.txt). 6 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Com um painel que desaparece ou perde o valor de seleção quando uma lista é filtrada, comece pelo ciclo de atualização, depois examine quem possui o estado. Use o capítulo de erros para distinguir uma pilha de widgets desequilibrada de uma operação que está atrasando o ciclo.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Ciclo e identidade

- [[01 Ciclo e identidade/cycle|Understanding the Lifecycle]]
- [[01 Ciclo e identidade/widgets|Understanding Widgets]]

## 02 Estado e interação

- [[02 Estado e interação/states|Understanding State]]
- [[02 Estado e interação/events|Understanding Events]]

## 03 Estilo e diagnóstico

- [[03 Estilo e diagnóstico/config|Understanding the Configuration]]
- [[03 Estilo e diagnóstico/common-issues|Common Issues]]

## Trilhas de consulta prática

- **Entender por que um painel não se mantém:** [[01 Ciclo e identidade/cycle|Understanding the Lifecycle]] → [[01 Ciclo e identidade/widgets|Understanding Widgets]] → [[02 Estado e interação/states|Understanding State]]
- **Separar apresentação de interação:** [[02 Estado e interação/events|Understanding Events]] → [[03 Estilo e diagnóstico/config|Understanding the Configuration]] → [[03 Estilo e diagnóstico/common-issues|Common Issues]]

[Documentação oficial da versão](https://sirmallard.github.io/Iris/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
