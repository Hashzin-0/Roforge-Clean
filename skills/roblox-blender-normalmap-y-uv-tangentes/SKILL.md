---
name: roblox-blender-normalmap-y-uv-tangentes
description: Isole um normal map invertido no Roblox Studio com uma amostra Blender tangente OpenGL +Y, uma UV de controle e comparação sob luz direcional.
license: MIT
---

# Blender → Roblox: provar o sinal de Y do normal map sem mascarar erros de UV

Use quando a placa de madeira, pedra ou metal parece ter relevo invertido ou não reagir à luz depois de chegar a **SurfaceAppearance.NormalMap**. Roblox espera **OpenGL +Y em espaço tangente**, não DirectX −Y, espaço de objeto ou mundo. Não corrija o projeto inteiro de uma vez: um erro local de costura pode vir de UV ou de tangentes, não do formato do mapa.

## 1. Prepare uma placa e uma referência conhecida

Faça uma amostra com um chanfro alto assimétrico e uma ranhura baixa fácil de reconhecer. Separe a geometria alta usada como referência da cópia plana/low-poly. Use uma ilha UV orientada, sem espelhamento no primeiro controle, anotando qual lado aponta para o topo da imagem. Guarde o projeto original e a orientação da ilha junto da versão da amostra.

No Blender, verifique o bake em **Tangent**, com os canais R→+X, G→+Y e B→+Z. Na prévia com Normal Map e Image Texture, use a mesma UV para a textura e para as tangentes e leia a imagem como **Non-Color**. Não use normal como imagem de cor. Se o mapa recebido de outra ferramenta estiver confirmado como DirectX, prefira reexportar ou rebakear em OpenGL; quando só a imagem existe, inverta apenas a convenção do canal G na cópia, sem espelhar a imagem inteira ou alterar R/B. Se a convenção não estiver comprovada, compare duas cópias de prova antes de escolher.

## 2. Compare o mesmo objeto e as mesmas luzes

Na bancada Studio, mantenha a malha low-poly, os outros mapas e a câmera iguais. Use uma placa geométrica que realmente tem o chanfro e a ranhura como controle, e na placa plana altere somente o SurfaceAppearance.NormalMap importado. Compare uma luz incidindo de cima e outra da direção oposta, com mesma intensidade. Evite usar a iluminação baked da cor como pista de normal.

| Resultado observado | Próxima verificação |
| --- | --- |
| Faceta que deveria reagir à luz de cima reage no lado oposto em toda a amostra | Compare +Y/−Y na bancada com amostra tangente OpenGL de procedência conhecida. |
| O erro só aparece em uma ilha espelhada ou ao longo de uma costura | Compare a UV de bake com a UV exportada; isole tangentes e orientação local. Não inverta G do pacote todo. |
| O mapa não muda nada, mesmo com luz e orientação controladas | Verifique o asset e se a malha foi exportada com tangentes, além de testar uma placa com mapa conhecido. Ausência de efeito não confirma sinal invertido. |

Controle de canal: de acordo com a referência Roblox, RGB (127, 127, 255) representa a normal plana; em uma amostra OpenGL orientada, a inclinação para cima na imagem aumenta G. Isso não significa que o verde sozinho possa provar profundidade em todo o material sem UV, tangentes e luz conhecidas.

**Aceite:** o relevo corresponde à referência física em ambas as direções de luz, a placa neutra permanece sem detalhe artificial e a versão final registra espaço tangente, +Y e a UV usada. Se a amostra chegou como arquivo sem tangentes verificáveis, registre a pendência em vez de garantir o êxito. Este procedimento não trata mapa Roughness, Metalness, composição alpha ou transporte GLB em geral.
