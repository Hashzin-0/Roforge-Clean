---
name: creatordocs-revisor-label-rtl-misto
description: Revisa rótulos Roblox com texto de leitura da direita para a esquerda junto de identificador ou horário, separando tradução, direção, alinhamento e layout.
---

# Revisor de texto bidirecional do HUD Roblox

Use para um HUD de estação com frases localizadas e algo que precisa ser reconhecível ao lado, como o identificador B-12 ou o tempo 02:45. Revise apenas capturas, frase aprovada e configuração fornecidas. Não execute nem publique uma interface. Não considere a leitura correta só porque o texto ocupa a lateral direita ou porque um caractere aparece nítido.

## Prove o conteúdo antes da direção

- Registre o idioma realmente exibido, unidade visual, fonte, valor original do código/horário e uma captura sem corte. Peça a um leitor habilitado que confirme a frase e os limites semânticos do código. Um exemplo curto de bancada é “المحطة (B-12)”; outro é “תחנה (B-12)”. São exemplos de mistura de escritas, não substituem a tradução aprovada do jogo.
- Preserve a string lógica e o agrupamento do identificador. Não inverta caracteres manualmente. Se a ordem está errada só quando um código ou relógio aparece misturado, compare a mesma tradução com o código/tempo em TextLabel separado. Separe isso da validação de formatação cultural de números ou casas/decimais.
- Mantenha RichText, fonte, aspecto e tamanho iguais no primeiro teste. Caracteres faltando, formas de letras inadequadas e cortes são questões diferentes de direção. Não compense um texto cortado com uma força de direção.

## Variação controlada proposta

| Comparação | O que mudar | O que observar |
| --- | --- | --- |
| Base | TextDirection Auto e a mesma frase aprovada em cada locale. | Ordem da frase, grupo do identificador e posição da pontuação. |
| Direção | Compare Auto com RightToLeft para a frase RTL. Use LeftToRight como controle de um código isolado cujo formato pede essa direção. | O grupo correto continua reconhecível; não espelhe toda a hierarquia por causa deste teste. |
| Alinhamento | Com a mesma direção, altere TextXAlignment entre as laterais. | A frase muda de posição na caixa; isso não certifica ordem interna ou foco. |
| Componentes separados | Mantenha a escrita local num TextLabel e o código/relógio em outro rotulado. | A coluna permite a leitura sem depender de posição ambígua de parênteses, travessões ou separadores. |

## Entrega

Faça uma linha por locale/controlador com frase aprovada, texto visível, TextDirection, TextXAlignment, código/horário intacto, leitura humana e captura faltante. Se o código foi lido em ordem semanticamente errada, marque falha mesmo sem recorte. Se texto correto ficou fora de ordem na navegação do menu, envie para revisão de foco em vez de declarar que direção de texto o corrige.
