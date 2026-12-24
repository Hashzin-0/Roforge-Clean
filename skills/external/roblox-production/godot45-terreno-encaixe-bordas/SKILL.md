---
name: godot45-terreno-encaixe-bordas
description: "Diagnostique costuras e interseções ao pintar estrada e margem com a matriz de vizinhos do TileSet no Godot 4.5."
---

# Corrigir bordas de terreno no TileMapLayer

## Quando usar

Num mapa top-down, a estrada funciona em linha reta, mas um cruzamento ou uma curva deixa a margem quebrada. Use este guia para decidir se falta um ladrilho, se seus encaixes foram rotulados incorretamente ou se o modo de pintura não combina com o resultado.

## Procedimento

1. Monte uma bancada de uma única camada de teste, com jogos pequenos de ponta, reta, curva, T, cruzamento e transição para vazio. Use o mesmo `TileSet` que a cena real. Se só um encaixe falhar, anote a orientação e a vizinhança exatas antes de duplicar o atlas.
2. Confirme que a camada usa o conjunto de terrenos correto e que a peça tem tanto o terreno central quanto os encaixes laterais ou de canto exigidos pelo modo do conjunto. A presença visual de um canto no PNG não o registra como conexão para o editor.
3. Compare os modos: `Connect` relaciona o pincel ao terreno vizinho da mesma camada; `Path` conecta as peças ao longo do traçado que você pintou; a seleção de ladrilhos específicos serve para isolar uma combinação na bancada. Se um T não se forma, tente a matriz de vizinhos antes de alterar a trilha principal.
4. Acrescente ao atlas as combinações realistas realmente ausentes e valide o resultado ao apagar uma ponta. Quando a escolha automática pretende conectar terreno da mesma camada, não use uma decoração de camada vizinha para fingir que a conexão existe.

## Caso de verificação proposto

Pinte uma estrada curvada, cruze-a com outra a partir de ambos os sentidos e apague uma entrada. Aceite se o encaixe final tiver vizinhança coerente, sem lacunas ou borda de orientação errada. Registre caso, modo e peça usada; não trate aparência correta em uma curva como validação de todas as combinações.

A bancada de bordas é reutilizável em ferramentas de mapas Roblox. O nó `TileMapLayer` e as opções de terreno descritas pertencem ao Godot, não ao Roblox Studio.

## Origem

Confira as [fontes e mudanças](SOURCE.md) e a [licença](LICENSE.txt). A bancada é uma proposta, não foi executada na Godot ou no Roblox Studio.
