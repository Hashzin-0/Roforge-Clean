---
name: creatordocs-uistyle-contrato-temas-roblox
description: Audita a folha raiz, tipos de tokens, estados de UI e precedência de regras durante troca de tema.
---

# Contrato de temas e prioridade de estilos no Roblox

## Use quando

Um ScreenGui está migrando para tokens ou quando a troca de tema muda cores e tamanhos de forma incompleta. Receba a árvore de instâncias, a lista de estados, os temas esperados e duas capturas de referência.

1. Declare o contrato de chaves e tipos compartilhado por todos os temas: cor permanece Color3, dimensões permanecem do tipo usado pelo componente. Não reaproveite a mesma chave para propriedades com tipos incompatíveis. Use o prefixo `$` nas referências a tokens, quando for definir a regra.
2. Confira qual `StyleLink` aplica uma única folha à raiz. Componha folha e temas pela derivação conforme o projeto. Rastreie `StyleRule.Selector` até instâncias efetivas: classe, tag e nome têm alvos diferentes; nomes podem se repetir. Para conflitos entre regras, compare `Priority` e não presuma a cascata do CSS do navegador.
3. Em um botão de exemplo, defina matriz com tema A/B e estados normal, hover e pressionado. Inclua um percurso de teclado ou controle; hover não equivale a foco. Se uma regra com modificador estilístico gera um componente virtual, examine a superfície resultante antes de tentar editar um filho físico inexistente.
4. Troque A → B → A numa cópia de teste em vez de mudar valores locais para disfarçar uma chave ausente. Confirme contraste e recortes para texto longo. Preserve valores do jogo, navegação e semântica do menu fora das decisões de tema.

## Critério de aceitação

Para cada célula, registre token esperado, regra que prevaleceu, propriedade observada e resultado. Provoque uma colisão de prioridade e a falta de uma chave em uma cópia. Confirme que uma árvore separada, sem o StyleLink da primeira, não mudou. Não declare que o tema está validado apenas por capturas da tela inicial.
