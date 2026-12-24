# Matter: arquitetura ECS e simulação no Roblox

Caderno autoral de arquitetura ECS para jogos Roblox. Liga consultas e entidades a estados derivados, máquinas de estados, reconciliação com o DataModel e replicação; o pacote de runtime Matter não acompanha o cofre.

Documentação autoral atribuída a **Eryn L. K. e colaboradores do Matter**, sob [MIT](https://github.com/matter-ecs/matter/blob/f31981ba5dbc481f637c08e9fa3765419d566501/LICENSE.md). 8 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Comece pelas entidades e consultas antes de modelar uma máquina de estados. Use reconciliação quando o DataModel precisar refletir um estado de simulação e compare o ciclo no servidor e nos clientes com o procedimento de replicação. Exemplos da ferramenta ficam só em Markdown para leitura.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Modelagem e consultas

- [[01 Modelagem e consultas/whyecs|Why ECS]]
- [[01 Modelagem e consultas/concepts|Core Concepts]]
- [[01 Modelagem e consultas/commonmistakes|Common Mistakes]]

## 02 Padrões de simulação

- [[02 Padrões de simulação/derivedstate|Derived state]]
- [[02 Padrões de simulação/statemachines|State Machines]]
- [[02 Padrões de simulação/reconciliation|Reconciliation]]

## 03 Integração com o Studio

- [[03 Integração com o Studio/collectionservice|Using CollectionService tags]]
- [[03 Integração com o Studio/replication|Replication]]

## Trilhas de consulta prática

- **Estado e fluxo de gameplay:** [[01 Modelagem e consultas/concepts|Core Concepts]] → [[02 Padrões de simulação/derivedstate|Derived state]] → [[02 Padrões de simulação/statemachines|State Machines]]
- **O que chega ao cliente:** [[02 Padrões de simulação/reconciliation|Reconciliation]] → [[03 Integração com o Studio/collectionservice|Using CollectionService tags]] → [[03 Integração com o Studio/replication|Replication]]

[Documentação oficial da versão](https://matter-ecs.github.io/matter/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
