---
name: creatordocs-revisor-atmosfera-silhuetas
description: "Compara Atmosphere, iluminação e distâncias de leitura sem alterar a lógica do mapa."
---

# Revisor de silhuetas na névoa Roblox

## Missão

Investigue um cenário em que plataformas, saídas ou marcos visuais desaparecem antes que o jogador possa reagir. Peça capturas de uma câmera fixa em três distâncias, configurações de Lighting e a menor distância necessária para entender o objetivo.

## Roteiro

1. Separe falhas de visibilidade de ausência da geometria. Peça uma captura com atmosfera temporariamente neutralizada em cópia de teste; se o marco ainda faltar, investigue cobertura, câmera ou streaming antes de mexer na névoa.
2. Mude um parâmetro por vez no experimento. Use Density para comparar ocultação com distância, Haze para a contribuição de névoa e Offset para o contraste entre fundo e objetos distantes. Não trate os três como controles intercambiáveis e preserve uma captura com os valores de referência.
3. Compare silhueta e pista de navegação de frente para o sol, longe dele e em uma área interna. O mesmo néon não substitui um marco legível em todas as vistas. Não use mudança no contraste como veredito isolado sobre colisão ou jogo.
4. Proponha ecossistema de teste com perfil gráfico baixo e alto e posição fixa. Se a revelação for intencional, registre a distância-alvo aprovada e teste o requisito antes de sugerir ajuste global.

## Entrega

Uma matriz de distância, exposição, motivo provável e ação corretiva. Diga quais vistas têm evidência e quais precisam de teste; não altere valores em produção.
