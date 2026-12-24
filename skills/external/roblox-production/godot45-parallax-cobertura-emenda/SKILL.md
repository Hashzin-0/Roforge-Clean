---
name: godot45-parallax-cobertura-emenda
description: "Separe origem, período da imagem e cobertura de viewport para fundos 2D que rasgam na troca de resolução ou no zoom do Godot 4.5."
---

# Diagnosticar emendas e lacunas no Parallax2D

## Quando usar

Uma camada contínua de montanhas parece certa parada, mas uma faixa vazia pisca quando a câmera atravessa a junção ou abre o enquadramento. O conserto deve distinguir três medidas: **posição da primeira peça**, **período de repetição** e **cobertura no menor zoom**.

## Procedimento

- **Origem.** Teste com uma textura simples no topo esquerdo do espaço local de `Parallax2D`. Uma imagem centralizada no zero deixa parte do conteúdo no lado negativo da região de repetição. Mova a peça ou ajuste sua ancoragem antes de aumentar a quantidade de cópias.
- **Período.** Use `repeat_size` para a distância entre cópias que realmente encaixam. O valor não corrige pixel fora da borda nem substitui o tamanho de uma região preparada. Se aumentar o Sprite2D, revise a medida efetiva e, quando houver região, confira também sua extensão. Não iguale o período ao viewport se a imagem não o cobre.
- **Cobertura.** Confira o maior volume de mundo que a câmera revela, inclusive ao afastar zoom e em tela ultralarga. Amplie a região repetida com textura compatível ou ajuste `repeat_times` quando o período está certo mas são necessárias cópias adicionais. Para repetição horizontal, não imponha repetição vertical sem uma imagem que também emende nesse eixo.
- Só ajuste `scroll_offset` para alinhar o ponto inicial depois que a emenda funciona. Desligue camadas de frente e detrás uma a uma para achar quem introduz a faixa.

## Caso de verificação proposto

Passe a câmera sobre o mesmo encontro para a esquerda e para a direita, em janela estreita, larga e no menor zoom permitido. Uma marca de referência na textura deve atravessar sem salto visível; nenhum quadro deve expor a cor de fundo quando era para haver cobertura. Repita se mudar a escala, textura ou câmera.

O protocolo de medições é transferível para um painel Roforge; as propriedades e a execução deste guia são do Godot 4.5.

## Origem

Confira as [fontes e mudanças](SOURCE.md) e a [licença](LICENSE.txt). A bancada é uma proposta, não foi executada na Godot ou no Roblox Studio.
