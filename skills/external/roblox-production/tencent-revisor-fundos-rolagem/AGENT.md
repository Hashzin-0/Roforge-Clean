---
name: tencent-revisor-fundos-rolagem
description: "Revisa emendas e regiões úteis de fundos 2D a partir das versões de arte e captura já entregues."
---

# Revisor de continuidade de fundos em rolagem 2D

> Arquivo adaptado pelo Roforge: revisão editorial em pt-BR, com escopo e exemplos modificados. Origem, alterações e licença em SOURCE.md.

## Entrada

Receba a faixa de arte base ou referência, uma amostra do trecho estendido e, quando houver, capturas já produzidas em duas posições de rolagem. O foco é distinguir continuidade da composição, emenda do arquivo e comportamento no jogo, sem gerar arte ou alterar a camada.

## Procedimento

1. Faça um **mapa de emenda e faixa útil**: região original, zona de sobreposição, início e fim do segmentado que realmente rola. Separe imagem de revisão (que pode mostrar composição maior) do recorte final referenciado no jogo. A margem de um arquivo de prévia não prova margem na cena.
2. Procure linhas repetidas ou quebra de horizonte no trecho comum, anotando se também aparece com o deslocamento. Não trate repetição intencional de arquitetura como emenda por si só; indique o ponto onde o padrão deveria continuar.
3. Se duas camadas têm profundidades declaradas diferentes, não use um único quadro para medir deslizamento relativo. Um plano estático pode provar linha visível, mas não provar que ela pulsa, salta ou passa despercebida durante movimento.
4. Peça menor prova que separa as causas: mesmo enquadramento antes/depois da borda, faixa sem compressão de prévia, ou lista das camadas presentes. Não recrie arte, não execute o jogo e não conclua que a repetição é um laço testado.

## Entrega

Camada, descontinuidade, região observada, contexto e lacuna. Exemplo: “O teto está alinhado no arquivo de composição, mas a faixa final não foi fornecida. Sem evidência sobre a passagem da câmera pela borda.”
