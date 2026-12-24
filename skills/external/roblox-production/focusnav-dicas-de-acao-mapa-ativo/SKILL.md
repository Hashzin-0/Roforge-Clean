---
name: focusnav-dicas-de-acao-mapa-ativo
description: "Faça o rodapé mudar de ações e ícones quando seleção e dispositivo mudam, sem traduzir nomes de tecla como se fossem comandos de jogo."
---

# Gerar dicas de comando a partir do mapa de ações ativo

## Quando usar

O rodapé de uma vitrine mostra “Abrir” com a tecla de compra mesmo quando o foco está num filtro. Depois de trocar de teclado para controle, alguns ícones permanecem antigos ou a legenda muda outro texto que não tem ligação com a tecla.

## Procedimento

1. Dê IDs semânticos a ações como “aplicar filtro”, “examinar” e “fechar”. Separe **ação presente no mapa do contexto**, **ação habilitada pela aplicação**, **atalho para a entrada preferida** e **rótulo traduzido**. Uma dica visível não concede acesso a uma ação desabilitada.
2. Para projetos que já usam React Focus Navigation, `useActiveEventMap` observa o mapa efetivamente disponível para a seleção atual. Use-o para derivar as dicas em vez de manter outro mapa manual para o rodapé. Não suponha que todo botão do jogo pertence àquela árvore comum.
3. Escolha o símbolo conforme o dispositivo ativo e o texto conforme a preferência de idioma. Ao mudar de dispositivo, preserve contexto e estado da aplicação; ao mudar de idioma, preserve a identidade da ação e valide largura da nova legenda. No toque, mantenha a ação visível e acionável sem exigir que a pessoa imite o botão de controle.
4. Mostre apenas dicas confirmadas no contexto atual. Se a ação não está disponível, remova a dica ou comunique seu estado; não preserve um símbolo antigo para preencher espaço.

## Caso de verificação proposto

Na vitrine, alterne entre filtro e card selecionável, troque de teclado para controle e depois volte ao toque. Faça a mesma sequência em português e japonês, incluindo uma tradução deliberadamente longa. Cada combinação deve anunciar a ação do contexto e a entrada correta, e manter o estado do filtro. Se o botão não é habilitado, o rodapé não promete execução.

## Origem

[Referências, atribuição e alterações](SOURCE.md) · [Licença MIT](LICENSE.txt). Verificação proposta, sem instalar a biblioteca ou executar esta skill no Studio.
