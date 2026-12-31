# Gui: indicação visual por voz

A ferramenta `guide_page_element` localiza elementos reais e retorna somente após o Gui chegar ao alvo e destacá-lo. Ela não clica, envia formulários ou lê valores de campos. A resposta falada é produzida pelo Gemini Live após o retorno da ferramenta.

- `query` é o texto visível ou rótulo; `kind` seleciona ação, link, card, texto, campo, aba ou busca automática. `within` limita a seção/card pelo título ou ID da seção.
- Para detalhes do catálogo, `resource_kind` e `resource_title` resolvem o recurso pelo índice público. O caminho é montado de slugs validados; resultados ambíguos ou buscas incompletas não são escolhidos automaticamente.
- Texto é localizado por intervalo DOM, inclusive entre spans e com normalização de acentos. A marca acompanha a rolagem e não altera o conteúdo. Cards usam o contorno SVG existente quando disponível.
- O movimento respeita movimento reduzido e a opção de animação do site. Toque, teclado, roda, saída da página ou encerramento da voz cancelam a indicação. O posicionamento automático não substitui a posição manual salva.
- Destaques duram até 12 segundos. Se o alvo não estiver disponível, a ferramenta retorna erro em vez de fingir que o mostrou.
