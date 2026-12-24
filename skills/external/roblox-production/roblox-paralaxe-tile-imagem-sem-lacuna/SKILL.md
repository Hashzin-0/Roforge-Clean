---
name: roblox-paralaxe-tile-imagem-sem-lacuna
description: "Monte um fundo de ScreenGui que repete ImageLabel num Frame recortado e continua cobrindo a tela ao mover a fase e redimensionar."
---

# Repetir um fundo em paralaxe sem faixas vazias no Roblox

## Quando usar

O fundo de um menu Roblox mostra uma faixa vazia quando a arte rola para o lado. Em uma janela pequena funciona; no tablet, a emenda aparece. Não altere a câmera 3D do jogador para resolver um fundo de ScreenGui.

## Procedimento

1. Use um Frame de máscara sem rotação com `ClipsDescendants` e uma camada filha para cada plano visual. Cada arte que repete deve ter bordas que realmente emendam. Configure `ImageLabel.ScaleType` como `Tile` e um `TileSize` coerente com a dimensão do período. Um preenchimento repetido não faz a textura virar um mosaico sem costura.
2. Separe largura visível W, largura da repetição P e deslocamento da camada. Para movimento horizontal, um filho com largura mínima W + P cobre a janela quando seu início se move entre −P e 0. Meça o Frame por `AbsoluteSize`; não use porcentagens diferentes na máscara e no período sem verificar a dimensão efetiva.
3. Desloque a fase visual em velocidades diferentes por camada e use o mesmo período efetivo quando reiniciar a fase. Se a janela ou a escala muda, refaça cobertura e confira a costura antes de alterar velocidades. Não deixe um layout de conteúdo reposicionar a camada de fundo pelo mesmo eixo.
4. Faça uma camada por vez, com cor contrastante atrás para revelar lacunas. Preserve uma alternativa estática para movimento reduzido ou ambientes em que o fundo não deve distrair. A área decorativa não precisa capturar toque.

## Caso de verificação proposto

Com janela de 420 px e período de 160 px, teste uma camada de pelo menos 580 px desde fase 0 até quase um período, nos dois sentidos. Redimensione para a maior largura suportada e repita com movimento desligado. A cor de diagnóstico não pode aparecer e o padrão não deve saltar na emenda.

## Origem

[Autoria, licença e referências nativas](SOURCE.md) · [Licença do porte](LICENSE.txt). É um procedimento Roblox, não compatibilidade com código de outra engine. Caso de teste proposto, sem execução no Studio.
