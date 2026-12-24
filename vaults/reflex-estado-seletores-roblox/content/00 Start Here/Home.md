# Reflex: estado, seletores e observadores no Roblox

Guia em inglês da biblioteca Roblox Reflex, voltado à composição do estado de jogo e à sua projeção em interfaces. O recorte separa ações de efeitos, acompanha mudanças em entidades e explica seletor memoizado e composição de produtores. Não instala Reflex nem inclui um runtime.

Documentação autoral atribuída a **Richard (littensy) e colaboradores**, sob [MIT](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/LICENSE.md). 8 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Em um inventário, separe inicialmente os dados persistidos do estado de seleção local. Identifique que ação realmente alterou os dados; só então escolha o seletor de slots visíveis. Teste remoção e reinscrição de um observador quando a interface fecha, para que abrir a mochila uma segunda vez não duplique o efeito.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Projetar o estado

- [[01 Projetar o estado/your-first-producer|Your First Producer]]
- [[01 Projetar o estado/organizing-producers|Organizing Producers]]
- [[01 Projetar o estado/combine-producers|combineProducers]]

## 02 Observar e selecionar

- [[02 Observar e selecionar/using-selectors|Using Selectors]]
- [[02 Observar e selecionar/subscribing-to-state|Subscribing to State]]
- [[02 Observar e selecionar/observers-and-entities|Observers and Entities]]

## 03 Interface e ordem de efeitos

- [[03 Interface e ordem de efeitos/selecting-state|Selecting State]]
- [[03 Interface e ordem de efeitos/middleware|Middleware]]

## Trilhas de consulta prática

- **De uma ação ao sinal na interface:** [[01 Projetar o estado/your-first-producer|Your First Producer]] → [[02 Observar e selecionar/using-selectors|Using Selectors]] → [[03 Interface e ordem de efeitos/selecting-state|Selecting State]]
- **Evitar efeitos duplicados:** [[01 Projetar o estado/combine-producers|combineProducers]] → [[02 Observar e selecionar/observers-and-entities|Observers and Entities]] → [[03 Interface e ordem de efeitos/middleware|Middleware]]

[Documentação oficial da versão](https://littensy.github.io/reflex/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
