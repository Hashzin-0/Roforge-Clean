# Knit: manter serviços e controladores no Roblox

Guia de manutenção para projetos Roblox existentes que usam Knit, framework arquivado pelo autor. Distingue serviços, controladores locais e as etapas KnitInit e KnitStart. Não é uma recomendação de adoção em jogos novos.

Documentação autoral atribuída a **Stephen Leitnick e colaboradores de Knit**, sob [MIT](https://github.com/Sleitnick/Knit/blob/bb1ecf3dea69ca89147b9abe802a8c14399cb5e5/LICENSE.md). 3 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Em um jogo que já usa Knit, localize a responsabilidade do serviço antes de alterar o controlador que exibe os pontos na tela. Se a interface depender de outro componente cedo demais, confira a ordem de inicialização e as regras da fase que pode aguardar sem bloquear a partida.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Estrutura do jogo

- [[01 Estrutura do jogo/services|Services]]
- [[01 Estrutura do jogo/controllers|Controllers]]

## 02 Ordem de inicialização

- [[02 Ordem de inicialização/executionmodel|Execution Model]]

## Trilhas de consulta prática

- **Separar regra do placar e apresentação local:** [[01 Estrutura do jogo/services|Services]] → [[01 Estrutura do jogo/controllers|Controllers]]
- **Localizar uma espera que impede a partida:** [[02 Ordem de inicialização/executionmodel|Execution Model]] → [[01 Estrutura do jogo/services|Services]]

[Documentação oficial da versão](https://sleitnick.github.io/Knit/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
