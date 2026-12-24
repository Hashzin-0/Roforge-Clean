# ProfileStore: persistência, sessões e testes no Roblox

Guia autoral para entender salvamento de perfis, encerramento de sessão, orçamento de requisições e testes com Mock no Roblox. Não instala o pacote, não configura Cloud e não acessa dados reais.

Documentação autoral atribuída a **loleris (Mad Studio) e colaboradores do ProfileStore**, sob [Apache-2.0](https://github.com/MadStudioRoblox/ProfileStore/blob/45c9847cbcf1fc260369c50eb335aba7c35aecdd/LICENSE). 5 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Leia sessões e migração antes de alterar a persistência de um jogo. Cruze a API com a tabela de requisições e os cenários de falha. Estude o exemplo com Mock; use um ambiente descartável. Não ative o acesso a DataStores de produção para reproduzir a documentação.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Sessões e migração

- [[01 Sessões e migração/profile-store-overview|ProfileStore: sessions and migration]]
- [[01 Sessões e migração/session-tutorial|A basic player profile lifecycle]]

## 02 Comportamento da API

- [[02 Comportamento da API/api|API reference]]
- [[02 Comportamento da API/data-request-budget|DataStore request budgeting]]

## 03 Testes e diagnóstico

- [[03 Testes e diagnóstico/troubleshooting|Testing and troubleshooting]]

## Trilhas de consulta prática

- **Trocas de sessão:** [[01 Sessões e migração/profile-store-overview|ProfileStore: sessions and migration]] → [[01 Sessões e migração/session-tutorial|A basic player profile lifecycle]] → [[02 Comportamento da API/api|API reference]]
- **Diagnosticar sem tocar dados reais:** [[03 Testes e diagnóstico/troubleshooting|Testing and troubleshooting]] → [[02 Comportamento da API/data-request-budget|DataStore request budgeting]] → [[02 Comportamento da API/api|API reference]]

[Documentação oficial da versão](https://madstudioroblox.github.io/ProfileStore/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-APACHE-2.0.txt|Licença Apache-2.0]]
