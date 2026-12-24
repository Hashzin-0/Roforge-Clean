---
name: roblox-config-compartilhada-estado-estacoes
description: "Evite que estações clonadas compartilhem tabelas mutáveis ou referências que deveriam apontar para seus próprios objetos em Roblox."
---

# Separar configuração compartilhada do estado de cada estação Roblox

## Quando usar

Dois terminais usam a mesma configuração de cores e ícones. Consultar uma lista no terminal B troca o conteúdo do terminal A. O problema pode ser a tabela de configuração compartilhada ou uma referência externa preservada durante Clone, não a identidade aparente no Explorer.

## Procedimento

1. Enumere valores que podem ser compartilhados deliberadamente: constantes de estilo, catálogo imutável, comportamento genérico. A seleção, o progresso e os recursos ativos de cada terminal devem pertencer a um novo objeto de estado, à própria Instance ou a atributos por terminal.
2. Lembre que `ModuleScript` retorna o mesmo valor nas chamadas subsequentes de require dentro da mesma execução Luau correspondente. Não escreva “terminal atual” no molde compartilhado. Se criar uma cópia de tabela, examine sub-tabelas e referências: uma cópia rasa não torna os valores aninhados independentes.
3. Em um Model clonado, confira se as referências esperadas apontam para descendentes que também foram clonados. Referências para objetos fora da árvore podem continuar apontando ao original. Valide descendentes não arquiváveis antes de exigir sua presença; não copie um controlador externo por acidente.
4. Diferencie estado visual por cliente de estado de jogo autorizado no servidor. Se o jogador usa uma estação, não trate uma seleção do cliente como alteração global da configuração. Descarte o estado quando o terminal perde sua vinculação.

## Caso de verificação proposto

Crie terminais A e B com o mesmo tema e duas listas locais. Alterar o item em B não muda A. Alterar uma configuração compartilhada autorizada produz o efeito esperado nos dois; a lista não muda. Feche B, remonte e verifique que seu estado foi reconstruído e que suas referências internas não apontam para A.

## Origem

[Autoria, licença e referências nativas](SOURCE.md) · [Licença do porte](LICENSE.txt). É um procedimento Roblox, não compatibilidade com código de outra engine. Caso de teste proposto, sem execução no Studio.
