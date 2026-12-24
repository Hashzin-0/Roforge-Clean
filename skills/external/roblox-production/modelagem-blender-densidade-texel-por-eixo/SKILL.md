---
name: modelagem-blender-densidade-texel-por-eixo
description: "Distingue esticamento anisotrópico de redução uniforme e fornece uma verificação com checker em painéis de escalas distintas."
---

# Medir densidade UV por eixo em módulos Blender → Roblox

## Quando usar

Módulos de um mesmo conjunto exibem quadrados de textura maiores ou alongados entre interfaces. Use em faces planas, opacas e medidas em unidades conhecidas. Não avalie por screenshots tirados a distâncias diferentes.

## Procedimento

1. Faça duas cópias de trabalho e anote largura e altura em espaço de mundo. Anote a resolução da imagem; com imagem retangular, use a largura em U e a altura em V. Compare primeiro a frente de cada módulo, não a área total.
2. Meça o intervalo UV da ilha frontal. Em cada eixo, multiplique seu intervalo pelo número de pixels do mapa e divida pela dimensão física correspondente, desde que a ilha esteja alinhada com os eixos UV. Para uma ilha girada, alinhe uma cópia de inspeção ou meça a extensão ao longo das arestas correspondentes em vez de usar sua caixa delimitadora.
3. Para painel de 2 m por 1 m com uma imagem 512² e ilha de 0,25 por 0,25, o resultado é 64 px/m em U e 128 px/m em V. Se o painel vizinho tem como alvo 128 nos dois eixos, dobre somente U para 0,50. Depois reposicione a ilha sem sobreposição nem margem comprometida.
4. Average Islands Scale pode equilibrar escalas entre ilhas, mas não resolve sozinho esticamento interno de uma ilha. Use um checker de quadrados como controle, com zoom e iluminação iguais.
5. Exporte somente a cópia corrigida. No Importer do Studio, confirme a unidade e compare as duas frentes no mesmo enquadramento. Se o arquivo abre antes e depois com U/V equivalentes mas a aparência muda no jogo, investigue a imagem selecionada e filtragem antes de voltar a mexer na geometria.

## Entrega

Tabela A/B com metros, resolução, intervalos UV, px/m por eixo, folga entre ilhas e um par de imagens sob o mesmo zoom. Registre teste no Studio como pendente se não houve execução.
