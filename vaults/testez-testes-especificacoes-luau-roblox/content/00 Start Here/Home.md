# TestEZ: especificações e testes locais no Roblox

Guia da versão fixada do TestEZ, com a estrutura dos módulos de especificação, expectativas, foco temporário de grupos e as fases de descoberta, plano, execução e relatório. Não é compatibilidade prometida com um executor externo nem uma instalação de dependências.

Documentação autoral atribuída a **Roblox e colaboradores de TestEZ**, sob [Apache-2.0](https://github.com/Roblox/testez/blob/26a5247631279154c74425b94583c189b8447d0f/LICENSE). 4 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Para uma interface de inventário, isole a regra que escolhe o próximo slot em um módulo. Separe a construção dos casos da execução, registre expectativas explícitas para os limites e confirme que nenhum FOCUS ou SKIP local ficou no conjunto entregue.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Organização e assertions

- [[01 Organização e assertions/writing-tests|Writing Tests]]
- [[01 Organização e assertions/api-reference|TestEZ API Reference]]

## 02 Diagnóstico e plano

- [[02 Diagnóstico e plano/debugging-tests|Debugging Tests]]
- [[02 Diagnóstico e plano/design|TestEZ Design Notes]]

## Trilhas de consulta prática

- **De uma regra a uma expectativa verificável:** [[01 Organização e assertions/writing-tests|Writing Tests]] → [[01 Organização e assertions/api-reference|TestEZ API Reference]] → [[02 Diagnóstico e plano/debugging-tests|Debugging Tests]]
- **Por que uma especificação aparece mas ainda não rodou:** [[02 Diagnóstico e plano/design|TestEZ Design Notes]] → [[02 Diagnóstico e plano/debugging-tests|Debugging Tests]]

[Documentação oficial da versão](https://roblox.github.io/testez/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-APACHE-2.0.txt|Licença Apache-2.0]]
