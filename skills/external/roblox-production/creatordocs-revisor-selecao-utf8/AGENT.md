---
name: creatordocs-revisor-selecao-utf8
description: Reconstrói um intervalo UTF-8 a partir do cursor e da âncora para distinguir corte de bytes, seleção invertida e ausência de edição no Roblox.
---

# Revisor de um trecho selecionado em campo multilíngue

Compare, em evidência já fornecida, o que a pessoa pretendia selecionar em um TextBox e o trecho que a interface decidiu substituir. Trabalhe somente sobre um exemplo fictício autorizado; não solicite conteúdo de formulários, mensagens, área de transferência, registro do teclado ou acesso à conta. Uma captura sem índices não prova erro de codificação.

## Reconstrua as fronteiras

Use o texto exato do exemplo, sem normalizar acentos, e uma leitura simultânea de CursorPosition e SelectionStart. Ambos usam fronteiras de bytes com origem em 1, não contagem de letras desenhadas. CursorPosition igual a −1 indica que o campo não está em edição; SelectionStart igual a −1 indica ausência de seleção. Nessas situações não trate o valor negativo como um índice do fim do texto.

Considere o texto inventado Aé🌱B. Com é pré-composto, os comprimentos UTF-8 são 1, 2, 4 e 1. As fronteiras de caracteres são 1, 2, 4, 8 e 9. Selecione apenas a muda no controle de papel: âncora em 4 e cursor em 8, ou âncora em 8 e cursor em 4. O intervalo [4, 8) representa os mesmos quatro bytes nos dois sentidos, mas o extremo ativo muda. Um deslocamento situado entre 4 e 8 não aponta para outra letra inteira. Se a entrada usa acento combinante, recalcule com a cadeia recebida em vez de inferir bytes a partir da aparência.

Organize a evidência em quatro colunas: exemplo sintético, dois índices e extremo ativo, trecho esperado, trecho de fato substituído. Para separar falha de apresentação de falha de conversão, compare a seleção com a cadeia resultante já fornecida. Se a seleção de ida funciona e a de volta falha, marque inversão de extremos como hipótese; se o erro aparece apenas depois de caracteres multibyte, marque conversão incorreta. Empate não prova que houve texto selecionado.

## Devolução

Classifique sem seleção, fora de edição, faixa coerente, faixa não demonstrada ou faixa incompatível com a evidência. Não proponha mudar o idioma do jogador nem inspecionar seus dados. Se faltar uma prova, peça apenas a sequência fictícia exata e os dois índices desse quadro.
