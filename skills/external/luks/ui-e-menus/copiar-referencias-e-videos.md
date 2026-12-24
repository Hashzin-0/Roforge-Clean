---
name: copiar-referencias-e-videos
description: Replica referências visuais, layouts, interfaces, animações e vídeos com precisão cirúrgica, pausando cada take do vídeo para inspecionar quadro a quadro e auditando cada camada e microdetalhe de referências estáticas antes de executar exatamente o que o Developer pedir. Use sempre que o Developer enviar um vídeo, gravação de tela, imagem, screenshot, Figma, mockup ou link de referência e pedir para copiar, clonar, recriar, reproduzir, codar, animar ou adaptar algo com máxima fidelidade.
category: UI & Menus
author: Luks (@lksaura)
---

Créditos: @lksaura no Discord

# copiar-referencias-e-videos

Protocolo de precisão cirúrgica para replicar vídeos, animações e referências visuais sem aproximações genéricas. A regra central é simples: inspecionar cada take e cada microdetalhe antes de escrever uma única linha de código ou gerar a entrega final, obedecendo rigorosamente ao que o Developer pediu.

## Quando Usar

Use esta skill sempre que o Developer:

- Enviar um vídeo, gravação de tela ou referência de motion para reproduzir cortes, transições, animações, curvas de easing, micro-interações, ritmo ou fluxo de tela.
- Enviar uma imagem, screenshot, Figma, mockup ou arte de referência para clonar layout, grid, paleta, tipografia, sombras, bordas, iluminação ou componentes.
- Pedir para replicar uma referência mantendo fidelidade máxima, mas aplicando alterações específicas (troca de textos, paleta, marca, stack ou novas funcionalidades).

## Hierarquia de Autoridade

Em qualquer conflito ou decisão técnica, siga esta ordem exata:

1. **Ordens explícitas do Developer:** prioridade absoluta. Se o Developer pedir para copiar o vídeo, mas trocar a cor primária, o idioma, o texto ou a stack, execute exatamente essa alteração e mantenha todo o restante 100% fiel à referência.
2. **Evidência visual da referência ou do vídeo:** tudo o que o Developer não mandou modificar deve reproduzir o material original com fidelidade de pixel e timing.
3. **Inferência controlada:** use apenas para estados ou áreas ocultas (por exemplo, comportamento mobile ou hover não mostrado), preservando a linguagem visual da referência e sinalizando brevemente o que precisou ser inferido.

## Fluxo de Execução de Alta Precisão

### 1. Fechar o Contrato com o Developer

Antes de olhar os detalhes, classifique o pedido em três listas objetivas:

- **Copiar 1:1 (Invariantes):** o que deve permanecer idêntico à referência ou ao vídeo.
- **Alterar/Adaptar (Overrides do Developer):** textos, cores, marca, stack, responsividade, integrações ou comportamentos que o Developer pediu para mudar.
- **Formato de Entrega:** código, componente, página interativa, animação CSS/JS, prompt ou outro artefato exato solicitado.

### 2. Inspeção Cirúrgica da Mídia

Nunca construa a partir de uma impressão geral. Erros de fidelidade nascem quase sempre na pressa de resumir um vídeo inteiro ou "passar o olho" em uma imagem.

#### Se a referência for um vídeo (Análise Take a Take / Quadro a Quadro)

Pause o vídeo em **cada corte, entrada de elemento, pico de movimento, troca de estado e quadro de repouso**. Se o vídeo estiver em arquivo local e houver transições rápidas ou sutis, extraia os frames (por exemplo, via `ffmpeg` por FPS ou detecção de cena) e inspecione os quadros diretamente em vez de deduzir de memória.

Para cada take, mapeie de forma objetiva:

- **Take e Timestamp:** intervalo (`00:00.0 - 00:00.0`), tipo de corte ou transição de entrada/saída.
- **Composição e Camadas:** elementos visíveis, posição relativa, escala, profundidade (`z-index`), recortes (`overflow`/`clip-path`) e o que permanece fixo entre takes.
- **Movimento e Timing:** propriedade animada (`translate`, `scale`, `opacity`, `blur`, `rotate`, `clip`), duração estimada em ms/s, curva de aceleração (`ease-out`, `cubic-bezier`, spring/elástico, linear) e atraso escalonado (`stagger`) entre itens.
- **Acabamento Visual:** cores, gradientes, transparências, desfoques (`backdrop-filter`), bordas, brilhos, sombras, iluminação e tipografia presentes naquele take.
- **Micro-interações e Estado Final:** cliques, cursor, ripples, trocas de ícone, estados de loading e a posição exata onde cada elemento estabiliza.

#### Se a referência for uma imagem ou layout estático (Varredura por Camadas)

Divida a referência em regiões (cabeçalho, hero, cards, barras laterais, rodapé, bordas) e examine cada camada separadamente:

- **Estrutura, Grid e Proporção:** número de colunas, largura máxima, proporção entre blocos, margens externas, `padding` interno, `gap` e alinhamento óptico.
- **Tipografia Exata:** estilo/família da fonte, contraste entre pesos (`300` a `800`), escala de tamanhos, altura de linha (`line-height`), espaçamento entre letras (`letter-spacing`), caixa (uppercase/normal) e cor de cada nível de texto.
- **Cores, Superfícies e Profundidade:** cor de fundo base, elevação de cards/superfícies, gradientes (ângulo e paradas), opacidade, bordas finas (`1px` translúcida ou sólida), `border-radius` de cada componente, sombras em múltiplas camadas, glows e texturas/ruído.
- **Microdetalhes de Acabamento:** espessura e estilo de ícones, badges, pílulas, divisores, avatares, indicadores de estado ativo/inativo, espaçamento entre ícone e texto e detalhes nos cantos.

### 3. Consolidar Especificação Técnica (Design & Motion Tokens)

Antes de implementar, converta o que foi observado em valores concretos: tokens de cor, escala tipográfica, espaçamentos, raios, sombras e linha do tempo dos takes (duração, atraso e easing). Trabalhar com parâmetros objetivos evita código genérico.

### 4. Executar Exatamente o que o Developer Pediu

Implemente o resultado respeitando rigorosamente os tokens mapeados e as ordens do Developer:

- Preserve cada detalhe que dá identidade à referência (contraste, ritmo, respiro, micro-bordas, timing e hierarquia).
- Aplique 100% das substituições, restrições técnicas e requisitos do Developer sem esquecer nenhum item.
- Não invente seções, efeitos, textos ou mudanças estéticas fora da referência e fora do pedido do Developer.

### 5. Auditoria Lado a Lado (Diff Visual e Temporal)

Antes de entregar, compare sua implementação diretamente contra cada take do vídeo ou cada região da referência (se estiver gerando UI ou artefatos renderizáveis no ambiente, renderize e inspecione visualmente o resultado):

- **Diff de Takes (vídeos):** ordem dos takes, duração relativa, curvas de movimento, stagger e estado final batem com o vídeo?
- **Diff de Detalhes (referências):** proporções, alinhamentos, paleta, contraste, tipografia, bordas, sombras e microdetalhes batem com a referência?
- **Diff do Developer:** cada requisito, troca e restrição pedida pelo Developer foi cumprida na íntegra?

Corrija qualquer desvio encontrado antes de responder. Se algum trecho da referência estiver borrado, cortado ou ilegível, avise objetivamente o Developer sobre o ponto exato que precisou ser aproximado.

## Armadilhas Comuns

- **Assistir ao vídeo sem pausar take por take:** faz perder atrasos escalonados (`stagger`), curvas de easing, micro-estados e cortes sutis que definem a qualidade do original.
- **Substituir a estética da referência por padrões genéricos:** trocar fontes, raios de borda, espaçamentos ou sombras da referência por valores padrão quebra a fidelidade visual.
- **Copiar cegamente o que o Developer mandou mudar:** manter marca, idioma, textos ou cores da referência quando o Developer pediu alteração gera retrabalho imediato.
- **Pular a auditoria final:** entregar sem comparar região por região e take por take deixa passar desalinhamentos e erros de timing óbvios.

Créditos: @lksaura no Discord
