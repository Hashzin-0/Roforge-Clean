# rbx-dom: formatos de arquivos e interoperabilidade no Roblox Studio

Guia técnico mantido pelos autores do rbx-dom para leitura de formatos Roblox, incluindo XML, contêiner binário, atributos, tags e limites de compatibilidade. Documentação comunitária do formato, não homologação pelo Roblox. Não inclui parser, arquivo de jogo, scripts ou instruções sobre bytecode.

Documentação autoral atribuída a **The Rojo Developers e colaboradores do rbx-dom**, sob [MIT](https://github.com/rojo-rbx/rbx-dom/blob/1dc23ee7d9c29fe68a0860389c0ee2a4daef4037/LICENSE.txt). 5 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Use XML para inspecionar hierarquia e propriedades de um modelo estático. Compare a cobertura antes de exportar uma interface ou parte para outro projeto. Consulte atributos e tags quando metadados não estiverem atravessando a conversão como previsto. Nenhum trecho testa ou executa código de um modelo.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Modelos, propriedades e portabilidade

- [[01 Modelos, propriedades e portabilidade/xml|Roblox XML Model Format, Version 4]]
- [[01 Modelos, propriedades e portabilidade/binary|Roblox Binary Model Format, Version 0]]
- [[01 Modelos, propriedades e portabilidade/compatibility|Compatibility Concerns]]

## 02 Atributos e marcações

- [[02 Atributos e marcações/attributes|Roblox Attributes Binary Format]]
- [[02 Atributos e marcações/binary-strings|BinaryString blobs]]

## Trilhas de consulta prática

- **Inspecionar a transferência de um modelo:** [[01 Modelos, propriedades e portabilidade/xml|Roblox XML Model Format, Version 4]] → [[01 Modelos, propriedades e portabilidade/binary|Roblox Binary Model Format, Version 0]] → [[01 Modelos, propriedades e portabilidade/compatibility|Compatibility Concerns]]
- **Recuperar metadados sem executar modelos:** [[02 Atributos e marcações/attributes|Roblox Attributes Binary Format]] → [[02 Atributos e marcações/binary-strings|BinaryString blobs]]

[Documentação oficial da versão](https://github.com/rojo-rbx/rbx-dom/tree/1dc23ee7d9c29fe68a0860389c0ee2a4daef4037/docs).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
