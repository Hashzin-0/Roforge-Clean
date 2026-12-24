---
name: creatordocs-blender-trim-quads-orientacao
description: "Escolha uma quadra guia no Blender, preserve o sentido da faixa UV e valide as junções com um padrão de diagnóstico no Studio."
---

# Mapear uma faixa de textura numa marquise curva do Roblox

Uma marquise curva precisa manter o friso e pequenas setas de manutenção orientados do começo ao fim. Ajustar o tamanho de cada face separadamente costuma inverter o padrão ou criar saltos. Faça um piloto em malha própria com topologia de quadriláteros conectados na faixa.

1. No Blender, copie a faixa da marquise para uma bancada de UV. Separe tampas, fundo e quinas duras quando não devem seguir o mesmo sentido da frente. Marque na malha onde começa o percurso do friso e o último segmento. Use uma imagem de diagnóstico própria com duas bordas coloridas, setas numa direção e uma grade numerada. Não comece validando com uma textura sem orientação aparente.
2. Defina a região da faixa no trim sheet. Se a textura mede 512 × 512 e o friso ocupa entre 144 e 224 px medidos do fundo rumo ao topo, reserve 8 px internos dos dois lados. O piloto usa de **152 a 216 px** (V aproximadamente 0,297–0,422), com bordas que não encostam em outra faixa. Confirme a convenção de coordenadas antes de ler um editor 2D com origem no topo.
3. No workspace UV Editing, desenrole uma **quadra guia** e posicione seus cantos na banda com o sentido definido no passo 1. Em um trecho reto, confira que a seta aponta rumo ao fim. Selecione o corredor de quads com a guia escolhida por último e aplique **Follow Active Quads**. O alinhamento parte dessa face; trocar a ativa por outra muda o resultado.
4. Navegue início, curva e fim no Blender. Se a faixa atravessou o limite em V, se a seta trocou de sentido ou se o desenho comprimiu demais na curva, não aceite pelo aspecto reto do UV Editor. Isole um trecho, reposicione ou reoriente o mapa e repita apenas o corredor. Evite empacotar automaticamente a faixa depois de alinhá-la sobre a imagem: o trim tem coordenadas planejadas.
5. Em Studio, aplique a cor de diagnóstico ao piloto autorizado e compare as mesmas três junções antes de trocar para a arte final. Se a costura só aparece após importar, confira se UV e imagem são do mesmo piloto. Se a área prevista dá certo de perto mas vaza outra faixa à distância, amplie a margem e compare de novo. Entregue a régua em pixels, a guia usada e duas capturas por versão.
