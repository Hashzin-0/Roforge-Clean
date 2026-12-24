---
name: roblox-surfacegui-camadas-oclusao
description: Organize fundo, controles e realces de um painel numa face Roblox, distinguindo ZIndex interno, ZOffset entre SurfaceGuis e oclusão pela geometria 3D.
license: MIT
---

# Organizar camadas de um painel 3D sem mudar sua geometria

Use ao decorar a mesma face de uma estação, como um console de navegação com placa de fundo, números e realce de estado. Evite levantar cada ornamento em uma peça nova só para que apareça na frente. A entrega é um mapa de camadas da UI nativa Roblox, não uma malha, efeito Beam, revisão de densidade ou roteamento de clique.

## 1. Monte um teste que mostre qual ordem está errada

Faça uma cópia descartável da face com dois retângulos de rótulos diferentes, uma faixa de teste semitransparente e um anteparo físico opaco. Congele câmera, iluminação, Face, Adornee, tamanho do painel e modo de sizing nas comparações. Não mude posição de partes quando estiver testando ordem de desenho.

| Quem precisa mudar de ordem? | Ajuste isolado | O que não deve mudar |
| --- | --- | --- |
| Dois filhos do mesmo SurfaceGui, no mesmo parent | Alterne seus GuiObject.ZIndex sem renumerar o restante. Confira ZIndexBehavior caso pertençam a subárvores diferentes. | A ordem entre dois SurfaceGuis e a cobertura pelo anteparo físico. |
| Dois SurfaceGuis na mesma face e na mesma peça | Dê valores distintos a ZOffset, mantenha a hierarquia interna e troque os valores entre os dois contêineres para isolar qual fica por cima. | A posição 3D ou a distância física da UI à peça. |
| Geometria opaca que passa diante do painel | Faça o mesmo teste com AlwaysOnTop desligado e ligado só em uma cópia diagnóstica. | A posição do anteparo e a necessidade de tomar uma decisão de oclusão para o jogo. |

ZIndex é ordem de desenho, não LayoutOrder; não altera a disposição dos filhos de uma lista. ZOffset não cria parallax, espessura ou distância e não substitui a separação espacial quando o design pede duas superfícies físicas. AlwaysOnTop pode alterar a aparência e deixar de respeitar a cobertura pela geometria; não o use como remendo para etiqueta atrás de fundo.

## 2. Construa a versão reutilizável

1. Mantenha fundo, texto e realce no mesmo SurfaceGui se nascerem, mudarem e sumirem juntos. Anote os grupos e reserve uma pequena faixa de ordem para realces; os elementos de texto e os botões preservam identidade e árvore.
2. Use um segundo SurfaceGui só quando a camada precisar de ciclo ou composição própria. Confirme que aponta para a mesma Face e o mesmo Adornee antes de mexer em ZOffset. Prefira dois valores diferentes que o teste mostra funcionar em vez de depender da ordem de criação.
3. Decida ocultação pelo jogo antes de aprovar. Em um console realmente preso ao mundo, comece com AlwaysOnTop desligado; se um indicador precisa permanecer visível por intenção de gameplay, proponha um indicador separado que não faça o painel inteiro parecer atravessar paredes.

**Aceite:** a troca da ordem certa move somente a camada-alvo; mudanças de estilo não alteram o enquadramento; visto de frente e na diagonal o anteparo cobre a estação quando esperado. Registre uma captura por comparação com quais propriedades mudaram. Não aceite clique nem acessibilidade só com uma captura: valide a interação em outra bancada.
