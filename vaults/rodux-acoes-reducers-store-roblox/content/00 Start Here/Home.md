# Rodux: ações, reducers e estado no Roblox

Coleção da biblioteca Rodux para jogos Roblox. Mostra como representar uma mudança por ação, calcular o próximo estado por reducers e observar o resultado pela store. Documentação da implementação Luau inspirada em Redux; não é um pacote para web ou outra engine.

Documentação autoral atribuída a **Roblox e colaboradores de Rodux**, sob [Apache-2.0](https://github.com/Roblox/rodux/blob/734fcc6ae0969d3ac736e7c37851cc237b38c7a1/LICENSE). 4 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Para entender por que o saldo mostrado pela loja mudou, identifique a ação de compra, acompanhe o reducer que calcula o saldo e só depois confira o estado observado pela interface. Não coloque compras, persistência nem outros efeitos externos dentro do reducer.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Modelo de estado

- [[01 Modelo de estado/motivation|Motivation]]
- [[01 Modelo de estado/store|Store]]

## 02 Mudanças previsíveis

- [[02 Mudanças previsíveis/actions|Actions]]
- [[02 Mudanças previsíveis/reducers|Reducers]]

## Trilhas de consulta prática

- **Seguir uma mudança de estado:** [[02 Mudanças previsíveis/actions|Actions]] → [[02 Mudanças previsíveis/reducers|Reducers]] → [[01 Modelo de estado/store|Store]]
- **Separar leitura de mutação:** [[01 Modelo de estado/motivation|Motivation]] → [[01 Modelo de estado/store|Store]]

[Documentação oficial da versão](https://roblox.github.io/rodux/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-APACHE-2.0.txt|Licença Apache-2.0]]
